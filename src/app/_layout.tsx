import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { COLORS, FONTS } from "../constants/theme";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { DataProvider } from "../context/DataContext";
import { useBukaDariNotifikasi } from "../hooks/useBukaDariNotifikasi";
import { aturPenangananNotifikasi } from "../services/pengingatPakan";

// Modul 5 (expo-notifications): tampilkan notifikasi juga saat aplikasi sedang dibuka.
aturPenangananNotifikasi();

/**
 * Navigation guard (Modul 4):
 * - Masih loading            -> tidak ada redirect, tampilkan spinner
 * - Belum login, di area app -> arahkan ke /(auth)/login
 * - Sudah login, di login    -> arahkan ke area app (tabs)
 * - Logout                   -> user menjadi null, otomatis kembali ke login
 */
function RootNavigator() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Ketuk notifikasi pengingat pakan -> buka detail kolam terkait
  useBukaDariNotifikasi(user?.id ?? null);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!user && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (user && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [user, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.headerDark },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: {
          fontFamily: FONTS.serif,
          fontWeight: "700",
          fontSize: 18,
        },
        headerBackTitle: "Kembali",
        contentStyle: { backgroundColor: COLORS.bg },
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="kolam/[id]" options={{ title: "Detail Kolam" }} />
      <Stack.Screen name="ikan/[id]" options={{ title: "Detail Ikan" }} />
      <Stack.Screen name="kamera-ikan" options={{ title: "Foto Ikan" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <DataProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </DataProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.bg,
  },
});
