/**
 * Modul 4: Klien Supabase tunggal (singleton).
 *
 * - URL dan Anon Key dibaca dari environment variable (.env), tidak di-hardcode.
 * - Session (access token + refresh token) disimpan lewat adapter ke
 *   expo-secure-store (Keychain iOS / Keystore Android), bukan AsyncStorage.
 * - Di web, expo-secure-store tidak tersedia, jadi dipakai localStorage
 *   sebagai fallback agar app tetap bisa diuji di browser.
 */
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    "EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY belum diisi. " +
      "Salin .env.example menjadi .env lalu isi dengan kredensial Supabase kalian.",
  );
}

const isWeb = Platform.OS === "web";

/** Adapter penyimpanan: SecureStore di perangkat, localStorage di web. */
const ExpoSecureStoreAdapter = {
  getItem: (key: string): Promise<string | null> =>
    isWeb
      ? Promise.resolve(
          typeof localStorage !== "undefined"
            ? localStorage.getItem(key)
            : null,
        )
      : SecureStore.getItemAsync(key),
  setItem: (key: string, value: string): Promise<void> => {
    if (isWeb) {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
      return Promise.resolve();
    }
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key: string): Promise<void> => {
    if (isWeb) {
      if (typeof localStorage !== "undefined") localStorage.removeItem(key);
      return Promise.resolve();
    }
    return SecureStore.deleteItemAsync(key);
  },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // wajib false di React Native
  },
});
