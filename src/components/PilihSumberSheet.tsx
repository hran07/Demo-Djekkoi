/*
=====================================================
TABLE OF CONTENTS
1.1 IMPORTS SECTION
1.2 PROPS
1.3 EXPORT DEFAULT FUNCTION
1.4 STYLESHEET SECTION
=====================================================
Bottom sheet pemilih sumber foto (Kamera / Galeri), pengganti Alert bawaan.
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS, SPACING } from "../constants/theme";

// 1.2 PROPS
interface PilihSumberSheetProps {
  visible: boolean;
  onClose: () => void;
  onKamera: () => void;
  onGaleri: () => void;
}

// 1.3 EXPORT DEFAULT FUNCTION
export default function PilihSumberSheet({
  visible,
  onClose,
  onKamera,
  onGaleri,
}: PilihSumberSheetProps) {
  // Tutup sheet dulu, baru jalankan aksi (iOS butuh jeda agar modal benar-benar hilang)
  function pilih(aksi: () => void) {
    onClose();
    setTimeout(aksi, Platform.OS === "ios" ? 300 : 0);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>Foto Ikan</Text>
          <Text style={styles.subtitle}>Ambil foto dari mana?</Text>

          <View style={styles.options}>
            <Pressable
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              onPress={() => pilih(onKamera)}
            >
              <View style={styles.iconCircle}>
                <Ionicons name="camera" size={26} color={COLORS.accent} />
              </View>
              <Text style={styles.optionTitle}>Kamera</Text>
              <Text style={styles.optionDesc}>Foto langsung</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              onPress={() => pilih(onGaleri)}
            >
              <View style={styles.iconCircle}>
                <Ionicons name="images" size={26} color={COLORS.accent} />
              </View>
              <Text style={styles.optionTitle}>Galeri</Text>
              <Text style={styles.optionDesc}>Pilih dari perangkat</Text>
            </Pressable>
          </View>

          <Pressable style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Batal</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// 1.4 STYLESHEET SECTION
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: SPACING.sm,
    paddingBottom: 28,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  title: {
    fontFamily: FONTS.sans,
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.ink,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  options: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  option: {
    flex: 1,
    alignItems: "center",
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.koiLight,
  },
  optionPressed: {
    opacity: 0.7,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  optionTitle: {
    fontFamily: FONTS.sans,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.ink,
  },
  optionDesc: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  cancel: {
    alignItems: "center",
    paddingVertical: 14,
    marginTop: SPACING.md,
  },
  cancelText: {
    fontFamily: FONTS.sans,
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.muted,
  },
});
