import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FONTS, RADIUS, SPACING } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { batalkanPengingatUser } from "../../services/pengingatPakan";

export default function AkunScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const nama = (user?.user_metadata?.nama as string | undefined) ?? "Pengguna";

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      // Notifikasi lokal tidak ikut hilang saat logout: batalkan jadwal pengingat milik akun ini
      if (user) await batalkanPengingatUser(user.id);
      await signOut(); // guard di _layout.tsx otomatis mengarahkan ke login
    } catch (error) {
      Alert.alert(
        "Gagal keluar",
        error instanceof Error ? error.message : "Coba lagi.",
      );
      setSigningOut(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + SPACING.md },
      ]}
    >
      {/* Tombol kecil di atas menu akun */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.feedbackBtn}
          onPress={() => router.push("/feedback")}
          activeOpacity={0.8}
        >
          <Text style={styles.feedbackText}>Feedback</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.heading}>Akun</Text>

      <View style={styles.card}>
        <Row label="Nama" value={nama} />
        <Row label="Email" value={user?.email ?? "-"} />
        <Row label="User ID" value={user?.id ?? "-"} mono last />
      </View>

      <TouchableOpacity
        style={[styles.signOut, signingOut && styles.signOutDisabled]}
        onPress={handleSignOut}
        disabled={signingOut}
        activeOpacity={0.85}
      >
        {signingOut ? (
          <ActivityIndicator color={COLORS.danger} />
        ) : (
          <Text style={styles.signOutText}>Keluar</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

function Row({
  label,
  value,
  mono,
  last,
}: {
  label: string;
  value: string;
  mono?: boolean;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text
        style={[styles.rowValue, mono && styles.mono]}
        numberOfLines={1}
        selectable
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.xl },
  topRow: { flexDirection: "row", justifyContent: "flex-end" },
  feedbackBtn: {
    backgroundColor: COLORS.accentSoft,
    borderRadius: RADIUS.pill,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  feedbackText: { color: COLORS.accent, fontSize: 12, fontWeight: "700" },
  heading: {
    fontFamily: FONTS.serif,
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.ink,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
  },
  row: { paddingVertical: 14 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  rowLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.muted,
    marginBottom: 4,
  },
  rowValue: { fontSize: 15, color: COLORS.ink },
  mono: { fontSize: 12, fontFamily: "monospace" },
  signOut: {
    marginTop: SPACING.lg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.dangerBar,
    backgroundColor: COLORS.dangerBg,
    paddingVertical: 14,
    alignItems: "center",
  },
  signOutDisabled: { opacity: 0.6 },
  signOutText: { color: COLORS.danger, fontWeight: "700", fontSize: 15 },
});
