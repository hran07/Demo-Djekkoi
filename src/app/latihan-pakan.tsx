import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";
import {
    Alert,
    FlatList,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

type FeedLog = {
  id: string;
  kolam_name: string;
  pakan_gram: number;
  created_at: string;
};

export default function FeedPakan() {
  const [kolam, setKolam] = useState("");
  const [gram, setGram] = useState(0);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<FeedLog[]>([]);

  const fetchPakanLog = async () => {
    const { data, error } = await supabase
      .from("feed_log")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setLogs(data);
    }
  };

  // 3. Jalankan fetchPakanLog otomatis saat halaman pertama kali dibuka
  useEffect(() => {
    fetchPakanLog();
  }, []);

  const handleSave = async () => {
    if (!kolam.trim() || gram <= 0) {
      Alert.alert("Data belum lengkap", "Isi nama kolam dan jumlah pakan dengan benar.");
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from("feed_log")
      .insert([{ kolam_name: kolam.trim(), pakan_gram: gram }]);
    setLoading(false);

    if (error) {
      Alert.alert("Gagal menyimpan", error.message);
    } else {
      Alert.alert("Berhasil", "Catatan pakan tersimpan.");
      setKolam("");
      setGram(0);
      fetchPakanLog(); // 4. Refresh daftar otomatis setelah simpan
    }
  };

  // 5. Hanya boleh ada SATU return utama yang membungkus form + daftar
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 8 }}>
        Tambah feed-log
      </Text>

      <TextInput
        placeholder="Nama Kolam..."
        value={kolam}
        onChangeText={setKolam}
        multiline
        style={{
          borderWidth: 1,
          padding: 10,
          borderRadius: 8,
          marginBottom: 8,
        }}
      />

      <TextInput
        placeholder="Berapa gram?.."
        keyboardType="numeric"
        value={gram ? String(gram) : ""}
        onChangeText={(text) => setGram(Number(text.replace(/[^0-9]/g, "")))}
        style={{
          borderWidth: 1,
          padding: 10,
          borderRadius: 8,
          marginBottom: 12,
        }}
      />

      <TouchableOpacity
        onPress={handleSave}
        style={{
          backgroundColor: "#2563EB",
          padding: 12,
          borderRadius: 8,
          marginBottom: 20,
        }}
      >
        <Text
          style={{ color: "white", textAlign: "center", fontWeight: "bold" }}
        >
          {loading ? "Menyimpan..." : "Simpan."}
        </Text>
      </TouchableOpacity>

      <Text style={{ fontWeight: "bold", fontSize: 16, marginBottom: 8 }}>
        Riwayat Pakan:
      </Text>

      {/* 6. Render daftar menggunakan FlatList */}
      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View
            style={{ padding: 12, borderBottomWidth: 1, borderColor: "#ddd" }}
          >
            <Text style={{ fontWeight: "bold" }}>{item.kolam_name}</Text>
            <Text>{item.pakan_gram} gram</Text>
          </View>
        )}
        ListEmptyComponent={<Text>Belum ada catatan pakan.</Text>}
      />
    </View>
  );
}
