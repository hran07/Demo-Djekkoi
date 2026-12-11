/**
 * DataContext (Modul 4): data kolam & ikan berasal dari Supabase.
 *
 * - Query ada di services/fishApi.ts; file ini mengurus state, Optimistic UI,
 *   dan rollback saat gagal.
 * - Data ditandai dengan pemiliknya (ownerId). Jika user yang login berbeda
 *   dari pemilik data (logout atau ganti akun), data langsung dianggap kosong
 *   saat render yang sama, jadi user B tidak sempat melihat data user A.
 */
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Alert } from "react-native";

import {
  deleteIkanRow,
  deleteKolamRow,
  fetchIkan,
  fetchKolam,
  IkanInput,
  insertIkan,
  insertKolam,
  KolamInput,
  updateFotoIkanRow,
  updateIkanRow,
  updateKolamRow,
  updateLokasiKolamRow,
  updateSertifikatIkanRow,
} from "../services/fishApi";
import { batalkanPengingatKolam } from "../services/pengingatPakan";
import { hapusFileStorage } from "../services/storageApi";
import { Ikan, Kolam, LokasiKolam, SertifikatIkan } from "../types";
import { useAuth } from "./AuthContext";

interface DataContextValue {
  kolam: Kolam[];
  ikan: Ikan[];
  riwayatVarietas: string[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addKolam: (input: KolamInput) => Promise<void>;
  updateKolam: (id: string, input: KolamInput) => Promise<void>;
  deleteKolam: (id: string) => Promise<void>;
  setLokasiKolam: (id: string, lokasi: LokasiKolam | null) => Promise<void>;
  addIkan: (input: IkanInput) => Promise<void>;
  updateIkan: (id: string, input: IkanInput) => Promise<void>;
  deleteIkan: (id: string) => Promise<void>;
  /** Modul 5: simpan / hapus path foto ikan. Mengembalikan true jika tersimpan di server. */
  setFotoIkan: (id: string, fotoPath: string | null) => Promise<boolean>;
  /** Modul 5: simpan / hapus sertifikat ikan. Mengembalikan true jika tersimpan di server. */
  setSertifikatIkan: (id: string, sertifikat: SertifikatIkan | null) => Promise<boolean>;
}

interface Store {
  ownerId: string | null;
  kolam: Kolam[];
  ikan: Ikan[];
}

const EMPTY: Store = { ownerId: null, kolam: [], ikan: [] };
const EMPTY_LIST: never[] = [];

/** Id sementara untuk baris optimistik yang belum dapat UUID dari server. */
const TEMP_PREFIX = "tmp-";
export const isTempId = (id: string) => id.startsWith(TEMP_PREFIX);
const tempId = () => `${TEMP_PREFIX}${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const samaVarietas = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

function ambilVarietasUnik(daftar: Ikan[]): string[] {
  const hasil: string[] = [];
  for (const item of daftar) {
    if (!hasil.some((v) => samaVarietas(v, item.varietas))) {
      hasil.push(item.varietas);
    }
  }
  return hasil;
}

const pesanError = (e: unknown) => (e instanceof Error ? e.message : String(e));

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [store, setStore] = useState<Store>(EMPTY);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hanya tampilkan data milik user yang sedang login.
  const milikku = userId !== null && store.ownerId === userId;
  const kolam = milikku ? store.kolam : EMPTY_LIST;
  const ikan = milikku ? store.ikan : EMPTY_LIST;

  const kolamRef = useRef<Kolam[]>(kolam);
  const ikanRef = useRef<Ikan[]>(ikan);
  kolamRef.current = kolam;
  ikanRef.current = ikan;

  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  const gagal = useCallback((judul: string, pesan: string) => {
    console.warn(`[DataContext] ${judul}:`, pesan);
    Alert.alert(judul, pesan);
  }, []);

  // Ubah daftar hanya jika user yang login masih pemilik data tersebut.
  const setKolam = useCallback((fn: (prev: Kolam[]) => Kolam[], forUser: string) => {
    setStore((s) => (s.ownerId === forUser ? { ...s, kolam: fn(s.kolam) } : s));
  }, []);
  const setIkan = useCallback((fn: (prev: Ikan[]) => Ikan[], forUser: string) => {
    setStore((s) => (s.ownerId === forUser ? { ...s, ikan: fn(s.ikan) } : s));
  }, []);

  const muat = useCallback(async (forUser: string) => {
    const [k, i] = await Promise.all([fetchKolam(), fetchIkan()]);
    if (userIdRef.current !== forUser) return; // user sudah berganti saat menunggu
    setStore({ ownerId: forUser, kolam: k, ikan: i });
    setError(null);
  }, []);

  // Muat saat login / ganti akun. Saat logout, buang data sepenuhnya.
  useEffect(() => {
    if (!userId) {
      setStore(EMPTY);
      setError(null);
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    let aktif = true;
    setIsLoading(true);
    setError(null);
    muat(userId)
      .catch((e) => {
        if (aktif) setError(pesanError(e));
      })
      .finally(() => {
        if (aktif) setIsLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, [userId, muat]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setIsRefreshing(true);
    try {
      await muat(userId);
    } catch (e) {
      setError(pesanError(e));
    } finally {
      setIsRefreshing(false);
    }
  }, [userId, muat]);

  // ── KOLAM ──────────────────────────────────────────────────────────────

  const addKolam = useCallback(
    async (input: KolamInput) => {
      const uid = userIdRef.current;
      if (!uid) return;
      const sementara = tempId();
      setKolam((prev) => [...prev, { id: sementara, ...input }], uid);
      try {
        const baru = await insertKolam(input);
        setKolam((prev) => prev.map((k) => (k.id === sementara ? baru : k)), uid);
      } catch (e) {
        setKolam((prev) => prev.filter((k) => k.id !== sementara), uid);
        gagal("Gagal menambah kolam", pesanError(e));
      }
    },
    [gagal, setKolam],
  );

  const updateKolam = useCallback(
    async (id: string, input: KolamInput) => {
      const uid = userIdRef.current;
      if (!uid) return;
      if (isTempId(id)) return gagal("Tunggu sebentar", "Kolam ini masih disimpan ke server.");
      const sebelum = kolamRef.current.find((k) => k.id === id);
      setKolam((prev) => prev.map((k) => (k.id === id ? { ...k, ...input } : k)), uid);
      try {
        await updateKolamRow(id, input);
      } catch (e) {
        if (sebelum) setKolam((prev) => prev.map((k) => (k.id === id ? sebelum : k)), uid);
        gagal("Gagal mengubah kolam", pesanError(e));
      }
    },
    [gagal, setKolam],
  );

  const deleteKolam = useCallback(
    async (id: string) => {
      const uid = userIdRef.current;
      if (!uid) return;
      if (isTempId(id)) return gagal("Tunggu sebentar", "Kolam ini masih disimpan ke server.");
      const kolamSebelum = kolamRef.current.find((k) => k.id === id);
      const ikanSebelum = ikanRef.current.filter((i) => i.kolamId === id);
      setKolam((prev) => prev.filter((k) => k.id !== id), uid);
      setIkan((prev) => prev.filter((i) => i.kolamId !== id), uid); // ON DELETE CASCADE di database
      try {
        await deleteKolamRow(id);
        // Baris ikan ikut terhapus (CASCADE); file fotonya dibersihkan sebisanya.
        ikanSebelum.forEach((i) => {
          hapusFileStorage(i.fotoPath);
          hapusFileStorage(i.sertifikat?.path);
        });
        batalkanPengingatKolam(uid, id); // jadwal pengingat pakan kolam ini tidak berlaku lagi
      } catch (e) {
        if (kolamSebelum) setKolam((prev) => [...prev, kolamSebelum], uid);
        setIkan((prev) => [...prev, ...ikanSebelum], uid);
        gagal("Gagal menghapus kolam", pesanError(e));
      }
    },
    [gagal, setKolam, setIkan],
  );

  /** Modul 5: simpan / hapus koordinat GPS kolam (Optimistic UI + rollback). */
  const setLokasiKolam = useCallback(
    async (id: string, lokasi: LokasiKolam | null) => {
      const uid = userIdRef.current;
      if (!uid) return;
      if (isTempId(id)) return gagal("Tunggu sebentar", "Kolam ini masih disimpan ke server.");
      const sebelum = kolamRef.current.find((k) => k.id === id);
      setKolam((prev) => prev.map((k) => (k.id === id ? { ...k, lokasi } : k)), uid);
      try {
        await updateLokasiKolamRow(id, lokasi);
      } catch (e) {
        if (sebelum) setKolam((prev) => prev.map((k) => (k.id === id ? sebelum : k)), uid);
        gagal("Gagal menyimpan lokasi kolam", pesanError(e));
      }
    },
    [gagal, setKolam],
  );

  // ── IKAN ───────────────────────────────────────────────────────────────

  /** Pakai penulisan varietas yang sudah ada (tanpa beda huruf besar/kecil). */
  const samakanVarietas = useCallback((nama: string): string => {
    const ada = ambilVarietasUnik(ikanRef.current).find((v) => samaVarietas(v, nama));
    return ada ?? nama.trim();
  }, []);

  const addIkan = useCallback(
    async (input: IkanInput) => {
      const uid = userIdRef.current;
      if (!uid) return;
      if (isTempId(input.kolamId)) {
        return gagal("Tunggu sebentar", "Kolam ini masih disimpan ke server.");
      }
      const data = { ...input, varietas: samakanVarietas(input.varietas) };
      const sementara = tempId();
      setIkan((prev) => [...prev, { id: sementara, ...data }], uid);
      try {
        const baru = await insertIkan(data);
        setIkan((prev) => prev.map((i) => (i.id === sementara ? baru : i)), uid);
      } catch (e) {
        setIkan((prev) => prev.filter((i) => i.id !== sementara), uid);
        gagal("Gagal menambah ikan", pesanError(e));
      }
    },
    [gagal, samakanVarietas, setIkan],
  );

  const updateIkan = useCallback(
    async (id: string, input: IkanInput) => {
      const uid = userIdRef.current;
      if (!uid) return;
      if (isTempId(id) || isTempId(input.kolamId)) {
        return gagal("Tunggu sebentar", "Data ini masih disimpan ke server.");
      }
      const data = { ...input, varietas: samakanVarietas(input.varietas) };
      const sebelum = ikanRef.current.find((i) => i.id === id);
      setIkan((prev) => prev.map((i) => (i.id === id ? { ...i, ...data } : i)), uid);
      try {
        await updateIkanRow(id, data);
      } catch (e) {
        if (sebelum) setIkan((prev) => prev.map((i) => (i.id === id ? sebelum : i)), uid);
        gagal("Gagal mengubah ikan", pesanError(e));
      }
    },
    [gagal, samakanVarietas, setIkan],
  );

  const deleteIkan = useCallback(
    async (id: string) => {
      const uid = userIdRef.current;
      if (!uid) return;
      if (isTempId(id)) return gagal("Tunggu sebentar", "Data ini masih disimpan ke server.");
      const sebelum = ikanRef.current.find((i) => i.id === id);
      setIkan((prev) => prev.filter((i) => i.id !== id), uid);
      try {
        await deleteIkanRow(id);
        hapusFileStorage(sebelum?.fotoPath);
        hapusFileStorage(sebelum?.sertifikat?.path);
      } catch (e) {
        if (sebelum) setIkan((prev) => [...prev, sebelum], uid);
        gagal("Gagal menghapus ikan", pesanError(e));
      }
    },
    [gagal, setIkan],
  );

  /** Modul 5: simpan path foto ikan (Optimistic UI + rollback), hapus file lama jika diganti. */
  const setFotoIkan = useCallback(
    async (id: string, fotoPath: string | null): Promise<boolean> => {
      const uid = userIdRef.current;
      if (!uid) return false;
      if (isTempId(id)) {
        gagal("Tunggu sebentar", "Data ikan ini masih disimpan ke server.");
        return false;
      }
      const sebelum = ikanRef.current.find((i) => i.id === id);
      setIkan((prev) => prev.map((i) => (i.id === id ? { ...i, fotoPath } : i)), uid);
      try {
        await updateFotoIkanRow(id, fotoPath);
        if (sebelum?.fotoPath && sebelum.fotoPath !== fotoPath) {
          hapusFileStorage(sebelum.fotoPath); // best-effort, tidak menunggu
        }
        return true;
      } catch (e) {
        if (sebelum) setIkan((prev) => prev.map((i) => (i.id === id ? sebelum : i)), uid);
        gagal("Gagal menyimpan foto ikan", pesanError(e));
        return false;
      }
    },
    [gagal, setIkan],
  );

  /** Modul 5: simpan metadata sertifikat (Optimistic UI + rollback), hapus file lama jika diganti. */
  const setSertifikatIkan = useCallback(
    async (id: string, sertifikat: SertifikatIkan | null): Promise<boolean> => {
      const uid = userIdRef.current;
      if (!uid) return false;
      if (isTempId(id)) {
        gagal("Tunggu sebentar", "Data ikan ini masih disimpan ke server.");
        return false;
      }
      const sebelum = ikanRef.current.find((i) => i.id === id);
      setIkan((prev) => prev.map((i) => (i.id === id ? { ...i, sertifikat } : i)), uid);
      try {
        await updateSertifikatIkanRow(id, sertifikat);
        if (sebelum?.sertifikat && sebelum.sertifikat.path !== sertifikat?.path) {
          hapusFileStorage(sebelum.sertifikat.path); // best-effort, tidak menunggu
        }
        return true;
      } catch (e) {
        if (sebelum) setIkan((prev) => prev.map((i) => (i.id === id ? sebelum : i)), uid);
        gagal("Gagal menyimpan sertifikat ikan", pesanError(e));
        return false;
      }
    },
    [gagal, setIkan],
  );

  const riwayatVarietas = useMemo(() => ambilVarietasUnik(ikan), [ikan]);

  const value = useMemo<DataContextValue>(
    () => ({
      kolam,
      ikan,
      riwayatVarietas,
      isLoading,
      isRefreshing,
      error,
      refresh,
      addKolam,
      updateKolam,
      deleteKolam,
      setLokasiKolam,
      addIkan,
      updateIkan,
      deleteIkan,
      setFotoIkan,
      setSertifikatIkan,
    }),
    [
      kolam,
      ikan,
      riwayatVarietas,
      isLoading,
      isRefreshing,
      error,
      refresh,
      addKolam,
      updateKolam,
      deleteKolam,
      setLokasiKolam,
      addIkan,
      updateIkan,
      deleteIkan,
      setFotoIkan,
      setSertifikatIkan,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData harus dipakai di dalam DataProvider");
  }
  return context;
}
