/**
 * Modul 4: AuthContext global.
 *
 * 1. Rehidrasi otomatis saat startup: supabase.auth.getSession() membaca
 *    session dari SecureStore (lewat adapter di lib/supabase.ts).
 * 2. Penyiar peristiwa langsung: onAuthStateChange memperbarui state setiap
 *    SIGNED_IN, SIGNED_OUT, dan TOKEN_REFRESHED ke seluruh layar.
 */
import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { supabase } from "../lib/supabase";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let aktif = true;

    // 1. Cek session yang tersimpan saat app pertama kali dibuka
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (aktif) setSession(data.session);
      })
      .catch((error) => {
        console.warn("[AuthContext] Gagal membaca session:", error);
      })
      .finally(() => {
        if (aktif) setIsLoading(false);
      });

    // 2. Dengarkan perubahan auth secara langsung
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoading(false);
    });

    return () => {
      aktif = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, session, isLoading, signOut }),
    [session, isLoading, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus dipakai di dalam AuthProvider");
  }
  return context;
}
