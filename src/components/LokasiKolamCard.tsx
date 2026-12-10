/*
=====================================================
TABLE OF CONTENTS
1.1 IMPORTS SECTION
1.2 PROPS
1.3 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION
    2.2 FUNCTION SECTION
        - ambilLokasi()  : permission -> ambil GPS -> simpan
        - bukaPeta()     : buka koordinat di aplikasi peta
        - hapusLokasi()  : konfirmasi lalu hapus koordinat
    2.3 MAIN RENDER SECTION
1.4 STYLESHEET SECTION
=====================================================
Modul 5 (Device Access) - expo-location.
Alur: tekan "Tandai Lokasi" -> cek layanan lokasi aktif -> minta permission
foreground -> jika granted ambil posisi -> kirim ke induk lewat onSimpan.
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { COLORS, FONTS, RADIUS, SPACING } from "../constants/theme";
import { LokasiKolam } from "../types";
import InfoRow from "./InfoRow";

// 1.2 PROPS
interface LokasiKolamCardProps {
  lokasi: LokasiKolam | null | undefined;
  onSimpan: (lokasi: LokasiKolam) => void;
  onHapus: () => void;
}

// 1.3 EXPORT DEFAULT FUNCTION
export default function LokasiKolamCard({ lokasi, onSimpan, onHapus }: LokasiKolamCardProps) {
  // 2.1 STATE SECTION
  const [isLoading, setIsLoading] = useState(false);

  // 2.2 FUNCTION SECTION
  async function ambilLokasi() {
    if (isLoading) return;
    setIsLoading(true);
    try {
      // 1. GPS / layanan lokasi di perangkat harus menyala
      const layananAktif = await Location.hasServicesEnabledAsync();
      if (!layananAktif) {
        Alert.alert("Layanan lokasi mati", "Nyalakan GPS / Layanan Lokasi di pengaturan perangkat, lalu coba lagi.");
        return;
      }

      // 2. Minta izin lokasi saat aplikasi dibuka (foreground)
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        if (canAskAgain) {
          Alert.alert("Izin lokasi ditolak", "Izin lokasi dibutuhkan untuk menandai posisi kolam.");
        } else {
          // Sistem tidak akan menampilkan dialog lagi: arahkan user ke pengaturan
          Alert.alert(
            "Izin lokasi diblokir",
            "Aktifkan izin lokasi untuk aplikasi ini lewat pengaturan perangkat.",
            [
              { text: "Batal", style: "cancel" },
              { text: "Buka Pengaturan", onPress: () => Linking.openSettings() },
            ],
          );
        }
        return;
      }

      // 3. Izin diberikan -> ambil posisi saat ini
      const posisi = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      // 4. Serahkan ke induk untuk disimpan (state + Supabase)
      onSimpan({
        latitude: posisi.coords.latitude,
        longitude: posisi.coords.longitude,
        akurasiM: posisi.coords.accuracy ?? null,
      });
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      Alert.alert("Gagal mengambil lokasi", pesan);
    } finally {
      setIsLoading(false);
    }
  }

  function bukaPeta() {
    if (!lokasi) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${lokasi.latitude},${lokasi.longitude}`;
    Linking.openURL(url).catch(() =>
      Alert.alert("Gagal membuka peta", "Tidak ada aplikasi yang bisa membuka peta."),
    );
  }

  function hapusLokasi() {
    Alert.alert("Hapus lokasi?", "Koordinat kolam ini akan dihapus.", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: onHapus },
    ]);
  }

  // 2.3 MAIN RENDER SECTION
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="location-outline" size={20} color={COLORS.accent} />
        <Text style={styles.title}>Lokasi Kolam</Text>
      </View>

      {lokasi ? (
        <>
          <InfoRow label="Latitude" value={lokasi.latitude.toFixed(6)} />
          <InfoRow label="Longitude" value={lokasi.longitude.toFixed(6)} />
          <InfoRow
            label="Akurasi"
            value={lokasi.akurasiM !== null ? `± ${Math.round(lokasi.akurasiM)} meter` : "Tidak diketahui"}
          />
        </>
      ) : (
        <Text style={styles.empty}>Lokasi kolam ini belum ditandai.</Text>
      )}

      <View style={styles.actions}>
        <Pressable
          style={[styles.primaryButton, isLoading && styles.disabled]}
          onPress={ambilLokasi}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="navigate" size={16} color="#FFFFFF" />
          )}
          <Text style={styles.primaryText}>
            {isLoading ? "Mengambil lokasi..." : lokasi ? "Perbarui Lokasi" : "Tandai Lokasi"}
          </Text>
        </Pressable>

        {lokasi && (
          <>
            <Pressable style={styles.secondaryButton} onPress={bukaPeta}>
              <Ionicons name="map-outline" size={16} color={COLORS.ink} />
              <Text style={styles.secondaryText}>Buka Peta</Text>
            </Pressable>
            <Pressable style={styles.iconButton} onPress={hapusLokasi} accessibilityLabel="Hapus lokasi">
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </Pressable>
          </>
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
  actions: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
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
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  secondaryText: {
    fontFamily: FONTS.sans,
    color: COLORS.ink,
    fontWeight: "600",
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
