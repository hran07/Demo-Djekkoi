/*
=====================================================
TABLE OF CONTENTS
1.1 IMPORTS SECTION
1.2 CONSTANTS & PROPS
1.3 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION
    2.2 FUNCTION SECTION
        - pilihSertifikat() : getDocumentAsync -> validasi -> upload -> simpan
        - bukaSertifikat()  : signed URL -> buka di aplikasi lain
        - hapusSertifikat() : konfirmasi lalu hapus
    2.3 MAIN RENDER SECTION
1.4 STYLESHEET SECTION
=====================================================
Modul 5 (Device Access) - expo-document-picker.
Alur: tekan "Pilih Berkas" -> getDocumentAsync (tanpa permission) ->
jika tidak canceled ambil assets[0] -> validasi tipe & ukuran -> upload ke
Storage -> kirim metadata ke induk lewat onSimpan.
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { Image } from "expo-image";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS, SPACING } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { useSignedUrl } from "../hooks/useSignedUrl";
import { ambilSignedUrl, buatPathFile, hapusFileStorage, unggahFile } from "../services/storageApi";
import { SertifikatIkan } from "../types";

// 1.2 CONSTANTS & PROPS
/** Tipe file yang boleh dipilih: sama dengan allowed_mime_types bucket koi-files. */
const MIME_DIIZINKAN = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const UKURAN_MAKS_BYTE = 10 * 1024 * 1024; // sama dengan file_size_limit bucket (10 MB)

const EKSTENSI_MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
const MIME_EKSTENSI: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface SertifikatIkanCardProps {
  ikanId: string;
  sertifikat: SertifikatIkan | null | undefined;
  /** Simpan metadata ke state + database. Mengembalikan true jika berhasil. */
  onSimpan: (sertifikat: SertifikatIkan) => Promise<boolean>;
  onHapus: () => void;
}

/** Sebagian perangkat tidak mengisi mimeType: tebak dari ekstensi nama file. */
function tentukanMime(asset: DocumentPicker.DocumentPickerAsset): string {
  if (asset.mimeType) return asset.mimeType;
  const ext = asset.name.split(".").pop()?.toLowerCase() ?? "";
  return EKSTENSI_MIME[ext] ?? "application/octet-stream";
}


// 1.3 EXPORT DEFAULT FUNCTION
export default function SertifikatIkanCard({
  ikanId,
  sertifikat,
  onSimpan,
  onHapus,
}: SertifikatIkanCardProps) {
  const { user } = useAuth();

  // 2.1 STATE SECTION
  const [isUploading, setIsUploading] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const adalahGambar = sertifikat?.mimeType.startsWith("image/") ?? false;
  const urlGambar = useSignedUrl(adalahGambar ? sertifikat?.path : null);

  // 2.2 FUNCTION SECTION
  async function pilihSertifikat() {
    if (!user || isUploading) return;

    // 1. Tampilkan pemilih berkas sistem. Tidak butuh permission seperti lokasi / kamera.
    //    copyToCacheDirectory (default true) menyalin file ke cache supaya uri bisa dibaca.
    let hasil: DocumentPicker.DocumentPickerResult;
    try {
      hasil = await DocumentPicker.getDocumentAsync({
        type: MIME_DIIZINKAN,
        multiple: false,
        // Android: biarkan content:// (bisa dibaca langsung); salinan cache ditolak izinnya di Expo Go.
        copyToCacheDirectory: Platform.OS !== "android",
      });
    } catch (e) {
      Alert.alert("Gagal membuka pemilih berkas", e instanceof Error ? e.message : String(e));
      return;
    }

    // 2. User menekan Batal -> tidak ada yang berubah
    if (hasil.canceled) return;

    // 3. Berhasil: assets berupa array, kita hanya pakai yang pertama (multiple: false)
    const asset = hasil.assets[0];
    const mimeType = tentukanMime(asset);

    if (!MIME_DIIZINKAN.includes(mimeType)) {
      Alert.alert("Tipe berkas tidak didukung", "Pilih berkas PDF atau gambar (JPG, PNG, WebP).");
      return;
    }
    if (asset.size !== undefined && asset.size > UKURAN_MAKS_BYTE) {
      Alert.alert("Berkas terlalu besar", "Ukuran maksimal sertifikat adalah 10 MB.");
      return;
    }

    // 4. Unggah ke Storage, lalu simpan metadata lewat induk
    setIsUploading(true);
    let pathBaru: string | null = null;
    try {
      pathBaru = await unggahFile({
        path: buatPathFile(user.id, "sertifikat", ikanId, MIME_EKSTENSI[mimeType] ?? "bin"),
        uri: asset.uri,
        contentType: mimeType,
        ukuranDiharapkan: asset.size,
      });
      const tersimpan = await onSimpan({ path: pathBaru, nama: asset.name, mimeType });
      if (!tersimpan) await hapusFileStorage(pathBaru); // database gagal -> jangan tinggalkan file yatim
    } catch (e) {
      if (pathBaru) await hapusFileStorage(pathBaru);
      Alert.alert("Gagal mengunggah sertifikat", e instanceof Error ? e.message : String(e));
    } finally {
      setIsUploading(false);
    }
  }

  async function bukaSertifikat() {
    if (!sertifikat || isOpening) return;
    setIsOpening(true);
    try {
      // Bucket privat: buat URL sementara, lalu serahkan ke aplikasi pembuka PDF / browser
      const url = await ambilSignedUrl(sertifikat.path);
      await Linking.openURL(url);
    } catch (e) {
      Alert.alert("Gagal membuka sertifikat", e instanceof Error ? e.message : String(e));
    } finally {
      setIsOpening(false);
    }
  }

  function hapusSertifikat() {
    Alert.alert("Hapus sertifikat?", "Berkas sertifikat ikan ini akan dihapus.", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: onHapus },
    ]);
  }

  // 2.3 MAIN RENDER SECTION
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="document-text-outline" size={20} color={COLORS.accent} />
        <Text style={styles.title}>Sertifikat Ikan</Text>
      </View>

      {sertifikat ? (
        <Pressable style={styles.fileRow} onPress={bukaSertifikat} disabled={isOpening}>
          <View style={styles.thumb}>
            {adalahGambar && urlGambar ? (
              <Image source={{ uri: urlGambar }} style={styles.thumbImage} contentFit="cover" />
            ) : (
              <Ionicons
                name={adalahGambar ? "image-outline" : "document-outline"}
                size={26}
                color={COLORS.accent}
              />
            )}
          </View>
          <View style={styles.fileInfo}>
            <Text style={styles.fileName} numberOfLines={2}>
              {sertifikat.nama}
            </Text>
            <Text style={styles.fileMeta}>
              {adalahGambar ? "Gambar" : "PDF"} · ketuk untuk membuka
            </Text>
          </View>
          {isOpening ? (
            <ActivityIndicator size="small" color={COLORS.accent} />
          ) : (
            <Ionicons name="open-outline" size={18} color={COLORS.muted} />
          )}
        </Pressable>
      ) : (
        <Text style={styles.empty}>Belum ada sertifikat (PDF atau gambar, maks. 10 MB).</Text>
      )}

      <View style={styles.actions}>
        <Pressable
          style={[styles.primaryButton, isUploading && styles.disabled]}
          onPress={pilihSertifikat}
          disabled={isUploading}
        >
          {isUploading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="attach" size={16} color="#FFFFFF" />
          )}
          <Text style={styles.primaryText}>
            {isUploading ? "Mengunggah..." : sertifikat ? "Ganti Berkas" : "Pilih Berkas"}
          </Text>
        </Pressable>
        {sertifikat && (
          <Pressable
            style={styles.iconButton}
            onPress={hapusSertifikat}
            disabled={isUploading}
            accessibilityLabel="Hapus sertifikat"
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

// 1.4 STYLESHEET SECTION
const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  title: {
    fontFamily: FONTS.sans,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.ink,
  },
  empty: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.muted,
    paddingVertical: SPACING.sm,
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.gap,
    padding: SPACING.gap,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  fileInfo: {
    flex: 1,
    gap: 2,
  },
  fileName: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.ink,
  },
  fileMeta: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.muted,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  primaryText: {
    fontFamily: FONTS.sans,
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  iconButton: {
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.dangerBg,
  },
  disabled: {
    opacity: 0.6,
  },
});
