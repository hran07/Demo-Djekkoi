import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FotoIkanCard from '../../components/FotoIkanCard';
import InfoRow from '../../components/InfoRow';
import SertifikatIkanCard from '../../components/SertifikatIkanCard';
import {
  COLORS,
  FONTS,
  KONDISI_IKAN_STYLE,
  RADIUS,
  SPACING,
} from '../../constants/theme';
import { LoadingState } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useSafeBack } from '../../hooks/useSafeBack';
import { buatPathFile, hapusFileStorage, unggahFile } from '../../services/storageApi';

// Foto dari galeri: tipe & ukuran sama dengan batas bucket koi-files.
const MIME_FOTO: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const UKURAN_MAKS_BYTE = 10 * 1024 * 1024;

export default function DetailIkanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useSafeBack();
  const { kolam, ikan, isLoading, deleteIkan, setFotoIkan, setSertifikatIkan } = useData();
  const { user } = useAuth();
  const [isUploadingFoto, setIsUploadingFoto] = useState(false);

  const item = ikan.find((x) => x.id === id);
  const kolamIkan = kolam.find((x) => x.id === item?.kolamId);

  if (!item) {
    if (isLoading) return <LoadingState />;
    return (
      <View style={styles.empty}>
        <Ionicons name="fish-outline" size={48} color={COLORS.muted} />
        <Text style={styles.emptyText}>Data ikan tidak ditemukan.</Text>
        <Pressable style={styles.secondaryButton} onPress={goBack}>
          <Text style={styles.secondaryText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  // Modul 5 (expo-image-picker): pilih foto dari galeri. Pemilih foto sistem tidak
  // butuh izin akses galeri; hasilnya (uri) diunggah dengan alur yang sama seperti kamera.
  const pilihDariGaleri = async () => {
    if (!user || isUploadingFoto) return;

    let hasil: ImagePicker.ImagePickerResult;
    try {
      hasil = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: false,
        quality: 0.7,
      });
    } catch (e) {
      Alert.alert('Gagal membuka galeri', e instanceof Error ? e.message : String(e));
      return;
    }
    if (hasil.canceled) return; // user menekan Batal

    const asset = hasil.assets[0];
    const mime = asset.mimeType ?? 'image/jpeg';
    const ekstensi = MIME_FOTO[mime];
    if (!ekstensi) {
      Alert.alert('Format tidak didukung', 'Pilih foto berformat JPG, PNG, atau WebP.');
      return;
    }
    if (asset.fileSize !== undefined && asset.fileSize > UKURAN_MAKS_BYTE) {
      Alert.alert('Foto terlalu besar', 'Ukuran maksimal foto adalah 10 MB.');
      return;
    }

    setIsUploadingFoto(true);
    let pathBaru: string | null = null;
    try {
      pathBaru = await unggahFile({
        path: buatPathFile(user.id, 'foto', item.id, ekstensi),
        uri: asset.uri,
        contentType: mime,
      });
      const tersimpan = await setFotoIkan(item.id, pathBaru);
      if (!tersimpan) await hapusFileStorage(pathBaru); // database gagal -> jangan tinggalkan file yatim
    } catch (e) {
      if (pathBaru) await hapusFileStorage(pathBaru);
      Alert.alert('Gagal mengunggah foto', e instanceof Error ? e.message : String(e));
    } finally {
      setIsUploadingFoto(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Hapus Ikan',
      `Hapus data ikan ${item.varietas}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            deleteIkan(item.id);
            goBack();
          },
        },
      ],
      { cancelable: true }
    );
  };

  const kondisiStyle = KONDISI_IKAN_STYLE[item.kondisi] || KONDISI_IKAN_STYLE.Sehat;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: item.varietas }} />

      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>{item.varietas}</Text>
          <View style={[styles.badge, { backgroundColor: kondisiStyle.bg }]}>
            <Text style={[styles.badgeText, { color: kondisiStyle.text }]}>
              {item.kondisi}
            </Text>
          </View>
        </View>

        <InfoRow label="Lokasi Kolam" value={kolamIkan?.nama ?? 'Belum ditentukan'} />
        <InfoRow label="Ukuran Rata-rata" value={`${item.ukuranCm} cm`} />
        <InfoRow label="Jumlah Populasi" value={`${item.jumlah} ekor`} />
      </View>

      {/* Modul 5: foto ikan (expo-camera) */}
      <FotoIkanCard
        fotoPath={item.fotoPath}
        onAmbilFoto={() =>
          router.push({ pathname: '/kamera-ikan', params: { ikanId: item.id } })
        }
        onPilihGaleri={pilihDariGaleri}
        isUploading={isUploadingFoto}
        onHapusFoto={() => setFotoIkan(item.id, null)}
      />

      {/* Modul 5: sertifikat ikan (expo-document-picker) */}
      <SertifikatIkanCard
        ikanId={item.id}
        sertifikat={item.sertifikat}
        onSimpan={(sertifikat) => setSertifikatIkan(item.id, sertifikat)}
        onHapus={() => setSertifikatIkan(item.id, null)}
      />

      {kolamIkan && (
        <Pressable
          style={styles.primaryButton}
          onPress={() =>
            router.push({
              pathname: '/kolam/[id]',
              params: { id: kolamIkan.id },
            })
          }
        >
          <Ionicons name="water-outline" size={20} color="#FFFFFF" />
          <Text style={styles.primaryText}>Lihat {kolamIkan.nama}</Text>
        </Pressable>
      )}

      <Pressable style={styles.dangerButton} onPress={handleDelete}>
        <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
        <Text style={styles.dangerText}>Hapus Data Ikan</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: SPACING.md,
    gap: SPACING.gap,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontFamily: FONTS.serif,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.ink,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
  },
  primaryText: {
    fontFamily: FONTS.sans,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.surface,
  },
  dangerText: {
    fontFamily: FONTS.sans,
    color: COLORS.danger,
    fontWeight: '600',
    fontSize: 15,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.bg,
  },
  emptyText: {
    fontFamily: FONTS.sans,
    color: COLORS.muted,
    fontSize: 14,
  },
  secondaryButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  secondaryText: {
    fontFamily: FONTS.sans,
    color: COLORS.ink,
    fontWeight: '600',
  },
});
