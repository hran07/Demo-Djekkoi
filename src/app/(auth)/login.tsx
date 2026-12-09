/**
 * Modul 4: Halaman Login & Daftar (Supabase Auth).
 * Satu form, dua mode (isRegistering). Redirect setelah sukses ditangani
 * oleh navigation guard di app/_layout.tsx saat session berubah.
 */
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { COLORS, FONTS, RADIUS, SPACING } from "../../constants/theme";
import { supabase } from "../../lib/supabase";

const MIN_PASSWORD_LENGTH = 6;

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nama, setNama] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: "error" | "success";
  } | null>(null);
  const [role, setRole] = useState("Farmer");

  const handleAuth = async () => {
    if (loading) return; // cegah submit ganda

    const cleanEmail = email.trim();
    const cleanNama = nama.trim();

    if (!cleanEmail || !password) {
      setMessage({ text: "Email dan kata sandi wajib diisi.", type: "error" });
      return;
    }
    if (isRegistering && !cleanNama) {
      setMessage({ text: "Nama wajib diisi.", type: "error" });
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setMessage({
        text: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
        type: "error",
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { nama: cleanNama, role: role } },
        });
        if (error) throw error;

        if (data.session) {
          // Konfirmasi email nonaktif: user langsung login, guard yang mengarahkan.
          return;
        }
        setIsRegistering(false);
        setMessage({
          text: "Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk.",
          type: "success",
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      setMessage({
        text:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan tak terduga.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegistering((prev) => !prev);
    setMessage(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.brand}>DJEKKOI FARM</Text>
          <Text style={styles.title}>
            {isRegistering ? "Buat Akun" : "Masuk"}
          </Text>
          <Text style={styles.subtitle}>
            {isRegistering
              ? "Daftar untuk mulai mencatat kolam dan ikan koi kamu."
              : "Masuk untuk membuka data kolam dan ikan kamu."}
          </Text>

          {isRegistering && (
            <>
              <Text style={styles.label}>Nama</Text>
              <TextInput
                style={styles.input}
                value={nama}
                onChangeText={setNama}
                placeholder="Nama kamu"
                placeholderTextColor={COLORS.muted}
                autoCapitalize="words"
                editable={!loading}
              />
            </>
          )}

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="nama@email.com"
            placeholderTextColor={COLORS.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />

          <Text style={styles.label}>Kata Sandi</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
            placeholderTextColor={COLORS.muted}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            onSubmitEditing={handleAuth}
          />

          {message && (
            <View
              style={[
                styles.message,
                message.type === "error"
                  ? styles.messageError
                  : styles.messageSuccess,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  {
                    color: message.type === "error" ? COLORS.danger : COLORS.ok,
                  },
                ]}
              >
                {message.text}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleAuth}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegistering ? "Daftar" : "Masuk"}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleMode}
            disabled={loading}
            style={styles.switchRow}
          >
            <Text style={styles.switchText}>
              {isRegistering ? "Sudah punya akun? " : "Belum punya akun? "}
              <Text style={styles.switchLink}>
                {isRegistering ? "Masuk" : "Daftar di sini"}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
  },
  brand: {
    fontFamily: FONTS.sans,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: COLORS.koiOrange,
  },
  title: {
    fontFamily: FONTS.serif,
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.ink,
    marginTop: SPACING.xs,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.muted,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  label: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.muted,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.ink,
  },
  message: {
    borderRadius: RADIUS.md,
    padding: 12,
    marginTop: SPACING.md,
  },
  messageError: { backgroundColor: COLORS.dangerBg },
  messageSuccess: { backgroundColor: COLORS.okBg },
  messageText: { fontSize: 13, fontWeight: "500" },
  button: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: SPACING.lg,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  switchRow: { marginTop: SPACING.md, alignItems: "center" },
  switchText: { fontSize: 13, color: COLORS.muted },
  switchLink: { color: COLORS.accent, fontWeight: "700" },
});
