import { supabase } from "@/lib/supabase";
import { useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function NotesScreen() {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!notes) {
      Alert.alert("Notes harus diisi");
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from("notes")
      .insert([{ deskripsi: notes }]);
    setLoading(false);

    if (error) {
      Alert.alert("Gagal pokonya");
    } else {
      Alert.alert("Berhasil, YEYY");
      setNotes("");
    }
  };

  return (
    <View>
      <Text>Buat note</Text>
      <TextInput
        value={notes}
        placeholder="Isi note disini..."
        onChangeText={setNotes}
        multiline
      />
      <TouchableOpacity onPress={handleSave}>
        <Text>{loading ? "Menyimpan..." : "Tambah"}</Text>
      </TouchableOpacity>
    </View>
  );
}
