import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { COLORS, RADIUS, SPACING } from "../constants/theme";
import { supabase } from "../lib/supabase";

export default function FeedbackScreen() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const clean = message.trim();
    if (!clean) {
      Alert.alert("Gagal", "Tulis feedback dulu.");
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from("feedbacks")
      .insert({ message: clean });
    setLoading(false);

    if (error) {
      Alert.alert("Gagal", error.message);
      return;
    }
    setMessage("");
    Alert.alert("Berhasil", "Feedback terkirim.");
  };

  return (
    <View style={styles.screen}>
      <TextInput
        style={styles.input}
        value={message}
        onChangeText={setMessage}
        placeholder="Tulis feedback di sini..."
        placeholderTextColor={COLORS.muted}
        multiline
        textAlignVertical="top"
        editable={!loading}
      />
      <TouchableOpacity
        style={styles.btn}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>Kirim</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: SPACING.md, backgroundColor: COLORS.bg },
  input: {
    minHeight: 140,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    fontSize: 15,
    color: COLORS.ink,
  },
  btn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "700" },
});
