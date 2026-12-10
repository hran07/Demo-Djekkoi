/**
 * Modul 5: helper Supabase Storage (dipakai bersama oleh foto ikan dan,
 * nanti, sertifikat ikan).
 *
 * - Satu bucket privat bernama `koi-files` (dibuat di supabase/schema.sql).
 * - Path WAJIB diawali user_id: `<user_id>/<kategori>/<id_ikan>/<nama-file>`.
 *   Policy storage mengecek folder pertama = auth.uid(), jadi user tidak bisa
 *   membaca / menulis file milik user lain.
 * - Bucket privat, jadi file dilihat lewat signed URL yang kedaluwarsa.
 */
import { supabase } from "../lib/supabase";

export const BUCKET_KOI = "koi-files";

/** Berapa lama signed URL berlaku (detik). */
export const SIGNED_URL_TTL_DETIK = 60 * 60;

export type KategoriFile = "foto" | "sertifikat";

/** Susun path unik: <userId>/<kategori>/<ikanId>/<timestamp>.<ext> */
export function buatPathFile(
  userId: string,
  kategori: KategoriFile,
  ikanId: string,
  ekstensi: string,
): string {
  const ext = ekstensi.replace(/^\./, "").toLowerCase() || "bin";
  return `${userId}/${kategori}/${ikanId}/${Date.now()}.${ext}`;
}

/**
 * Unggah file lokal (uri dari kamera / document picker) ke Storage.
 * Melempar Error jika gagal. Mengembalikan path yang tersimpan.
 */
export async function unggahFile(params: {
  path: string;
  uri: string;
  contentType: string;
}): Promise<string> {
  const { path, uri, contentType } = params;

  // React Native bisa fetch() URI file:// lalu membaca isinya sebagai ArrayBuffer.
  const respons = await fetch(uri);
  const isi = await respons.arrayBuffer();

  const { error } = await supabase.storage
    .from(BUCKET_KOI)
    .upload(path, isi, { contentType, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

/** URL sementara untuk menampilkan file di bucket privat. */
export async function ambilSignedUrl(
  path: string,
  detik: number = SIGNED_URL_TTL_DETIK,
): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET_KOI).createSignedUrl(path, detik);
  if (error || !data) throw new Error(error?.message ?? "Gagal membuat URL file.");
  return data.signedUrl;
}

/**
 * Hapus file dari Storage. BEST-EFFORT: tidak pernah melempar error, karena
 * dipakai sebagai pembersihan setelah operasi utama (database) berhasil.
 */
export async function hapusFileStorage(path: string | null | undefined): Promise<void> {
  if (!path) return;
  try {
    const { error } = await supabase.storage.from(BUCKET_KOI).remove([path]);
    if (error) console.warn("[storageApi] Gagal menghapus file:", error.message);
  } catch (e) {
    console.warn("[storageApi] Gagal menghapus file:", e);
  }
}
