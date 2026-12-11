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
import { File } from "expo-file-system";
import { Platform } from "react-native";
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

/** Baca file lewat XMLHttpRequest (andal untuk file:// dan content:// di React Native). */
function bacaViaXhr(uri: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response as ArrayBuffer);
    xhr.onerror = () => reject(new Error(`Gagal membaca file dari perangkat (${uri.slice(0, 40)}).`));
    xhr.responseType = "arraybuffer";
    xhr.open("GET", uri);
    xhr.send();
  });
}

/**
 * Baca isi file lokal. Web: fetch. Native: coba expo-file-system dulu; jika
 * ditolak izinnya (mis. di Expo Go, folder cache hasil document picker bisa
 * di luar sandbox yang diizinkan) atau hasilnya tidak sesuai ukuran, pakai XHR.
 */
async function bacaIsiFile(uri: string, ukuranDiharapkan?: number): Promise<ArrayBuffer> {
  const valid = (b: ArrayBuffer) =>
    b.byteLength > 0 && (ukuranDiharapkan === undefined || b.byteLength === ukuranDiharapkan);

  if (Platform.OS === "web") {
    const b = await (await fetch(uri)).arrayBuffer();
    if (b.byteLength === 0) throw new Error("Isi file kosong, coba pilih / ambil ulang.");
    return b;
  }

  try {
    const b = await new File(uri).arrayBuffer();
    if (valid(b)) return b;
  } catch (e) {
    console.warn("[storageApi] File.arrayBuffer gagal, pakai XHR:", e);
  }

  const b = await bacaViaXhr(uri);
  if (b.byteLength === 0) throw new Error("Isi file kosong, coba pilih / ambil ulang.");
  if (ukuranDiharapkan !== undefined && b.byteLength !== ukuranDiharapkan) {
    throw new Error("File terbaca tidak lengkap, coba pilih / ambil ulang.");
  }
  return b;
}

/**
 * Unggah file lokal (uri dari kamera / document picker) ke Storage.
 * Melempar Error jika gagal. Mengembalikan path yang tersimpan.
 */
export async function unggahFile(params: {
  path: string;
  uri: string;
  contentType: string;
  /** Ukuran asli (byte) bila diketahui, untuk mendeteksi file terbaca terpotong. */
  ukuranDiharapkan?: number;
}): Promise<string> {
  const { path, uri, contentType } = params;

  const isi = await bacaIsiFile(uri, params.ukuranDiharapkan);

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
