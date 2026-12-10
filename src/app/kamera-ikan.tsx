/*
=====================================================
TABLE OF CONTENTS
1.1 IMPORTS SECTION
1.2 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION
    2.2 FUNCTION SECTION
        - ambilFoto()   : takePictureAsync -> simpan uri sementara
        - simpanFoto()  : upload ke Storage -> simpan path ke database
        - gantiKamera() : depan <-> belakang
    2.3 CONDITIONAL RENDERING (permission loading / ditolak / ikan tidak ada)
    2.4 MAIN RENDERING (preview hasil / kamera)
1.3 STYLESHEET SECTION
=====================================================
Modul 5 (Device Access) - expo-camera.
Alur: buka layar (param ikanId) -> cek permission -> CameraView ->
tekan shutter -> pratinjau -> "Pakai Foto" -> upload -> simpan path -> kembali.
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import React, { useRef, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FONTS, RADIUS, SPACING } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useSafeBack } from "../hooks/useSafeBack";
import { buatPathFile, hapusFileStorage, unggahFile } from "../services/storageApi";

// 1.2 EXPORT DEFAULT FUNCTION
export default function KameraIkanScreen() {
  const { ikanId } = useLocalSearchParams<{ ikanId: string }>();
  const goBack = useSafeBack();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { ikan, setFotoIkan } = useData();
  const item = ikan.find((x) => x.id === ikanId);

  // 2.1 STATE SECTION
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [cameraReady, setCameraReady] = useState(false);
  const [isTaking, setIsTaking] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [fotoUri, setFotoUri] = useState<string | null>(null);

  // 2.2 FUNCTION SECTION
  function gantiKamera() {
    setFacing((sekarang) => (sekarang === "back" ? "front" : "back"));
  }

  async function ambilFoto() {
    if (!cameraReady || isTaking) return;
    setIsTaking(true);
    try {
      const hasil = await cameraRef.current?.takePictureAsync({ quality: 0.7 });
      if (hasil?.uri) setFotoUri(hasil.uri);
    } catch (e) {
      Alert.alert("Gagal mengambil foto", e instanceof Error ? e.message : String(e));
    } finally {
      setIsTaking(false);
    }
  }

  async function simpanFoto() {
    if (!fotoUri || !item || !user || isUploading) return;
    setIsUploading(true);
    let pathBaru: string | null = null;
    try {
      // 1. Unggah file ke Storage
      pathBaru = await unggahFile({
        path: buatPathFile(user.id, "foto", item.id, "jpg"),
        uri: fotoUri,
        contentType: "image/jpeg",
      });
      // 2. Simpan path ke database (file lama dibersihkan oleh DataContext)
      const tersimpan = await setFotoIkan(item.id, pathBaru);
      if (!tersimpan) {
        await hapusFileStorage(pathBaru); // database gagal -> jangan tinggalkan file yatim
        return;
      }
      goBack();
    } catch (e) {
      if (pathBaru) await hapusFileStorage(pathBaru);
      Alert.alert("Gagal mengunggah foto", e instanceof Error ? e.message : String(e));
    } finally {
      setIsUploading(false);
    }
  }

  // 2.3 CONDITIONAL RENDERING
  if (!item) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: "Foto Ikan" }} />
        <Ionicons name="fish-outline" size={48} color={COLORS.muted} />
        <Text style={styles.message}>Data ikan tidak ditemukan.</Text>
        <Pressable style={styles.secondaryButton} onPress={goBack}>
          <Text style={styles.secondaryText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: "Foto Ikan" }} />
        <ActivityIndicator color={COLORS.accent} />
        <Text style={styles.message}>Memeriksa izin kamera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: "Foto Ikan" }} />
        <Ionicons name="camera-outline" size={48} color={COLORS.muted} />
        <Text style={styles.message}>Aplikasi membutuhkan akses kamera untuk memotret ikan.</Text>
        {permission.canAskAgain ? (
          <Pressable style={styles.primaryButton} onPress={requestPermission}>
            <Text style={styles.primaryText}>Izinkan Kamera</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.primaryButton} onPress={() => Linking.openSettings()}>
            <Text style={styles.primaryText}>Buka Pengaturan</Text>
          </Pressable>
        )}
      </View>
    );
  }

  // 2.4 MAIN RENDERING
  if (fotoUri) {
    return (
      <View style={styles.dark}>
        <Stack.Screen options={{ title: `Foto ${item.varietas}` }} />
        <Image source={{ uri: fotoUri }} style={styles.fill} contentFit="contain" />
        <View style={[styles.controls, { paddingBottom: insets.bottom + SPACING.md }]}>
          <Pressable
            style={styles.ghostButton}
            onPress={() => setFotoUri(null)}
            disabled={isUploading}
          >
            <Ionicons name="refresh" size={18} color="#FFFFFF" />
            <Text style={styles.ghostText}>Ulangi</Text>
          </Pressable>
          <Pressable
            style={[styles.primaryButton, isUploading && styles.disabled]}
            onPress={simpanFoto}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.primaryText}>{isUploading ? "Mengunggah..." : "Pakai Foto"}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.dark}>
      <Stack.Screen options={{ title: `Foto ${item.varietas}` }} />
      <CameraView
        ref={cameraRef}
        style={styles.fill}
        facing={facing}
        onCameraReady={() => setCameraReady(true)}
        onMountError={(e) => Alert.alert("Kamera gagal dibuka", e.message)}
      />
      <View style={[styles.controls, styles.controlsOverlay, { paddingBottom: insets.bottom + SPACING.md }]}>
        <View style={styles.sideSlot} />
        <Pressable
          style={[styles.shutter, (!cameraReady || isTaking) && styles.disabled]}
          onPress={ambilFoto}
          disabled={!cameraReady || isTaking}
          accessibilityLabel="Ambil foto"
        >
          <View style={styles.shutterInner} />
        </Pressable>
        <Pressable style={styles.sideSlot} onPress={gantiKamera} accessibilityLabel="Ganti kamera">
          <Ionicons name="camera-reverse-outline" size={30} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  dark: {
    flex: 1,
    backgroundColor: "#000000",
  },
  fill: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.md,
    padding: SPACING.lg,
    backgroundColor: COLORS.bg,
  },
  message: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.muted,
    textAlign: "center",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  controlsOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  sideSlot: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#FFFFFF",
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  primaryText: {
    fontFamily: FONTS.sans,
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  ghostButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  ghostText: {
    fontFamily: FONTS.sans,
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 15,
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
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.5,
  },
});
