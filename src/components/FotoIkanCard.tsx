/*
=====================================================
TABLE OF CONTENTS
1.1 IMPORTS SECTION
1.2 PROPS
1.3 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION (signed URL foto)
    2.2 FUNCTION SECTION (konfirmasi hapus)
    2.3 MAIN RENDER SECTION
1.4 STYLESHEET SECTION
=====================================================
Modul 5 (Device Access) - expo-camera.
Kartu foto di detail ikan. Pengambilan foto sendiri ada di layar
src/app/kamera-ikan.tsx; kartu ini hanya menampilkan dan memicu aksinya.
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS, SPACING } from "../constants/theme";
import { useSignedUrl } from "../hooks/useSignedUrl";

// 1.2 PROPS
interface FotoIkanCardProps {
  fotoPath: string | null | undefined;
  onAmbilFoto: () => void;
  onHapusFoto: () => void;
}

// 1.3 EXPORT DEFAULT FUNCTION
export default function FotoIkanCard({ fotoPath, onAmbilFoto, onHapusFoto }: FotoIkanCardProps) {
  // 2.1 STATE SECTION
  const url = useSignedUrl(fotoPath);

  // 2.2 FUNCTION SECTION
  function konfirmasiHapus() {
    Alert.alert("Hapus foto?", "Foto ikan ini akan dihapus.", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: onHapusFoto },
    ]);
  }

  // 2.3 MAIN RENDER SECTION
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="camera-outline" size={20} color={COLORS.accent} />
        <Text style={styles.title}>Foto Ikan</Text>
      </View>

      <View style={styles.frame}>
        {fotoPath ? (
          url ? (
            <Image source={{ uri: url }} style={styles.image} contentFit="cover" transition={150} />
          ) : (
            <ActivityIndicator color={COLORS.accent} />
          )
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={40} color={COLORS.muted} />
            <Text style={styles.placeholderText}>Belum ada foto.</Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.primaryButton} onPress={onAmbilFoto}>
          <Ionicons name="camera" size={16} color="#FFFFFF" />
          <Text style={styles.primaryText}>{fotoPath ? "Ganti Foto" : "Ambil Foto"}</Text>
        </Pressable>
        {fotoPath && (
          <Pressable style={styles.iconButton} onPress={konfirmasiHapus} accessibilityLabel="Hapus foto">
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
  frame: {
    height: 220,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.koiLight,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    alignItems: "center",
    gap: SPACING.sm,
  },
  placeholderText: {
    fontFamily: FONTS.sans,
    fontSize: 14,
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
});
