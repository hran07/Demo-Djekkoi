/*
=====================================================
TABLE OF CONTENTS
1.1 IMPORTS SECTION
1.2 CONSTANTS & PROPS
1.3 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION
    2.2 FUNCTION SECTION
        - muatDaftar()      : baca jadwal milik OS untuk kolam ini
        - tambahPengingat() : izin -> jadwalkan notifikasi harian
        - hapusPengingat()  : batalkan jadwal
        - ubahJam() / ubahMenit() : stepper pemilih waktu
    2.3 CONDITIONAL RENDERING (web tidak didukung)
    2.4 MAIN RENDER SECTION
1.4 STYLESHEET SECTION
=====================================================
Modul 5 (Device Access) - expo-notifications (library device access lain).
Alur: pilih jam -> "Tambah" -> cek / minta izin notifikasi -> jika granted
jadwalkan notifikasi lokal harian (trigger DAILY) -> tampil di daftar.
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS, SPACING } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { isTempId } from "../context/DataContext";
import {
  batalkanPengingat,
  daftarPengingat,
  jadwalkanPengingat,
  PENGINGAT_DIDUKUNG,
  pastikanIzinNotifikasi,
} from "../services/pengingatPakan";
import { PengingatPakan } from "../types";

// 1.2 CONSTANTS & PROPS
const LANGKAH_MENIT = 5;
const JAM_AWAL = 8;

interface PengingatPakanCardProps {
  kolamId: string;
  kolamNama: string;
}

const dua = (n: number) => String(n).padStart(2, "0");

// 1.3 EXPORT DEFAULT FUNCTION
export default function PengingatPakanCard({ kolamId, kolamNama }: PengingatPakanCardProps) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  // 2.1 STATE SECTION
  const [daftar, setDaftar] = useState<PengingatPakan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [jam, setJam] = useState(JAM_AWAL);
  const [menit, setMenit] = useState(0);

  // 2.2 FUNCTION SECTION
  const muatDaftar = useCallback(async () => {
    if (!userId) return;
    try {
      setDaftar(await daftarPengingat(userId, kolamId));
    } catch (e) {
      console.warn("[PengingatPakanCard] Gagal membaca jadwal:", e);
    } finally {
      setIsLoading(false);
    }
  }, [userId, kolamId]);

  useEffect(() => {
    if (PENGINGAT_DIDUKUNG) muatDaftar();
    else setIsLoading(false);
  }, [muatDaftar]);

  async function tambahPengingat() {
    if (!userId || isBusy) return;
    if (isTempId(kolamId)) {
      Alert.alert("Tunggu sebentar", "Kolam ini masih disimpan ke server.");
      return;
    }
    if (daftar.some((p) => p.jam === jam && p.menit === menit)) {
      Alert.alert("Sudah ada", `Pengingat pukul ${dua(jam)}:${dua(menit)} sudah dibuat untuk kolam ini.`);
      return;
    }

    setIsBusy(true);
    try {
      // 1. Pastikan izin notifikasi
      const izin = await pastikanIzinNotifikasi();
      if (izin === "denied") {
        Alert.alert("Izin notifikasi ditolak", "Izin dibutuhkan agar pengingat pakan bisa muncul.");
        return;
      }
      if (izin === "blocked") {
        Alert.alert(
          "Izin notifikasi diblokir",
          "Aktifkan notifikasi untuk aplikasi ini lewat pengaturan perangkat.",
          [
            { text: "Batal", style: "cancel" },
            { text: "Buka Pengaturan", onPress: () => Linking.openSettings() },
          ],
        );
        return;
      }

      // 2. Izin diberikan -> jadwalkan notifikasi harian, lalu segarkan daftar
      await jadwalkanPengingat({ userId, kolamId, kolamNama, jam, menit });
      await muatDaftar();
    } catch (e) {
      Alert.alert("Gagal membuat pengingat", e instanceof Error ? e.message : String(e));
    } finally {
      setIsBusy(false);
    }
  }

  function hapusPengingat(item: PengingatPakan) {
    Alert.alert("Hapus pengingat?", `Pengingat pukul ${dua(item.jam)}:${dua(item.menit)} akan dihapus.`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await batalkanPengingat(item.id);
            await muatDaftar();
          } catch (e) {
            Alert.alert("Gagal menghapus pengingat", e instanceof Error ? e.message : String(e));
          }
        },
      },
    ]);
  }

  const ubahJam = (selisih: number) => setJam((j) => (j + selisih + 24) % 24);
  const ubahMenit = (selisih: number) =>
    setMenit((m) => (m + selisih * LANGKAH_MENIT + 60) % 60);

  // 2.3 CONDITIONAL RENDERING
  if (!PENGINGAT_DIDUKUNG) {
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <Ionicons name="notifications-outline" size={20} color={COLORS.accent} />
          <Text style={styles.title}>Pengingat Pakan</Text>
        </View>
        <Text style={styles.empty}>Pengingat pakan hanya tersedia di aplikasi Android / iOS.</Text>
      </View>
    );
  }

  // 2.4 MAIN RENDER SECTION
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="notifications-outline" size={20} color={COLORS.accent} />
        <Text style={styles.title}>Pengingat Pakan</Text>
      </View>

      {isLoading ? (
        <ActivityIndicator color={COLORS.accent} style={styles.loader} />
      ) : daftar.length === 0 ? (
        <Text style={styles.empty}>Belum ada pengingat. Notifikasi akan muncul setiap hari.</Text>
      ) : (
        daftar.map((p) => (
          <View key={p.id} style={styles.row}>
            <Ionicons name="alarm-outline" size={18} color={COLORS.accent} />
            <Text style={styles.rowTime}>
              {dua(p.jam)}:{dua(p.menit)}
            </Text>
            <Text style={styles.rowMeta}>setiap hari</Text>
            <Pressable
              style={styles.iconButton}
              onPress={() => hapusPengingat(p)}
              accessibilityLabel={`Hapus pengingat ${dua(p.jam)}:${dua(p.menit)}`}
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
            </Pressable>
          </View>
        ))
      )}

      <View style={styles.picker}>
        <View style={styles.stepper}>
          <Pressable style={styles.stepButton} onPress={() => ubahJam(1)} accessibilityLabel="Tambah jam">
            <Ionicons name="chevron-up" size={18} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.stepValue}>{dua(jam)}</Text>
          <Pressable style={styles.stepButton} onPress={() => ubahJam(-1)} accessibilityLabel="Kurangi jam">
            <Ionicons name="chevron-down" size={18} color={COLORS.ink} />
          </Pressable>
        </View>

        <Text style={styles.colon}>:</Text>

        <View style={styles.stepper}>
          <Pressable style={styles.stepButton} onPress={() => ubahMenit(1)} accessibilityLabel="Tambah menit">
            <Ionicons name="chevron-up" size={18} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.stepValue}>{dua(menit)}</Text>
          <Pressable style={styles.stepButton} onPress={() => ubahMenit(-1)} accessibilityLabel="Kurangi menit">
            <Ionicons name="chevron-down" size={18} color={COLORS.ink} />
          </Pressable>
        </View>

        <Pressable
          style={[styles.primaryButton, isBusy && styles.disabled]}
          onPress={tambahPengingat}
          disabled={isBusy}
        >
          {isBusy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="add" size={18} color="#FFFFFF" />
          )}
          <Text style={styles.primaryText}>Tambah</Text>
        </Pressable>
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
    marginBottom: SPACING.sm,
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
  loader: {
    paddingVertical: SPACING.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  rowTime: {
    fontFamily: FONTS.sans,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.ink,
  },
  rowMeta: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.muted,
  },
  iconButton: {
    padding: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerBg,
  },
  picker: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  stepper: {
    alignItems: "center",
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: SPACING.sm,
  },
  stepButton: {
    padding: SPACING.xs,
  },
  stepValue: {
    fontFamily: FONTS.sans,
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.ink,
    minWidth: 32,
    textAlign: "center",
  },
  colon: {
    fontFamily: FONTS.sans,
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.ink,
  },
  primaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginLeft: SPACING.sm,
  },
  primaryText: {
    fontFamily: FONTS.sans,
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  disabled: {
    opacity: 0.6,
  },
});
