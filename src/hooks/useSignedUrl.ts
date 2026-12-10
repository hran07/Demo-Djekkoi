/**
 * Modul 5: ambil signed URL untuk file di bucket privat.
 * Hasil di-cache di memori (per path) supaya daftar ikan yang banyak tidak
 * meminta ulang URL yang sama setiap render.
 */
import { useEffect, useState } from "react";
import { ambilSignedUrl, SIGNED_URL_TTL_DETIK } from "../services/storageApi";

interface CacheItem {
  url: string;
  kedaluwarsaPada: number; // ms epoch
}

const CACHE = new Map<string, CacheItem>();
const MARGIN_MS = 60 * 1000; // anggap kedaluwarsa 1 menit lebih cepat

function dariCache(path: string | null | undefined): string | null {
  if (!path) return null;
  const item = CACHE.get(path);
  if (!item || item.kedaluwarsaPada - MARGIN_MS <= Date.now()) return null;
  return item.url;
}

/** Buang URL yang di-cache (dipanggil saat file diganti / dihapus). */
export function lupakanSignedUrl(path: string | null | undefined) {
  if (path) CACHE.delete(path);
}

export function useSignedUrl(path: string | null | undefined): string | null {
  const [hasil, setHasil] = useState<{ path: string; url: string } | null>(null);

  useEffect(() => {
    if (!path || dariCache(path)) return;
    let aktif = true;
    ambilSignedUrl(path)
      .then((url) => {
        CACHE.set(path, { url, kedaluwarsaPada: Date.now() + SIGNED_URL_TTL_DETIK * 1000 });
        if (aktif) setHasil({ path, url });
      })
      .catch((e) => console.warn("[useSignedUrl] Gagal:", e));
    return () => {
      aktif = false;
    };
  }, [path]);

  if (!path) return null;
  return dariCache(path) ?? (hasil?.path === path ? hasil.url : null);
}
