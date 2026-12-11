/**
 * Modul 4: query Supabase untuk tabel `kolam` dan `ikan`.
 *
 * - Semua fungsi async dan melempar Error jika Supabase mengembalikan error,
 *   sehingga pemanggil (DataContext) cukup memakai try/catch.
 * - Mapping snake_case (database) <-> camelCase (src/types) dilakukan di sini,
 *   jadi tipe Kolam/Ikan di src/types tidak berubah.
 * - user_id tidak dikirim: diisi default auth.uid() oleh database dan dijaga RLS.
 */
import { supabase } from "../lib/supabase";
import { Ikan, KondisiIkan, Kolam, LokasiKolam, SertifikatIkan, StatusKolam } from "../types";

/** Input form kolam. Lokasi GPS diubah lewat updateLokasiKolamRow, bukan lewat form. */
export type KolamInput = Omit<Kolam, "id" | "lokasi">;
/** Input form ikan. Foto & sertifikat diubah lewat fungsi khusus, bukan lewat form. */
export type IkanInput = Omit<Ikan, "id" | "fotoPath" | "sertifikat">;

interface KolamRow {
  id: string;
  nama: string;
  jenis: string;
  kapasitas: number;
  status: StatusKolam;
  latitude: number | null;
  longitude: number | null;
  akurasi_m: number | null;
}

interface IkanRow {
  id: string;
  kolam_id: string;
  varietas: string;
  ukuran_cm: number;
  jumlah: number;
  kondisi: KondisiIkan;
  foto_path: string | null;
  sertifikat_path: string | null;
  sertifikat_nama: string | null;
  sertifikat_mime: string | null;
}

const toKolam = (row: KolamRow): Kolam => ({
  id: row.id,
  nama: row.nama,
  jenis: row.jenis,
  kapasitas: Number(row.kapasitas),
  status: row.status,
  // Kolom koordinat bertipe double/real: bisa datang sebagai string, jadi di-Number-kan.
  lokasi:
    row.latitude !== null && row.longitude !== null
      ? {
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          akurasiM: row.akurasi_m !== null ? Number(row.akurasi_m) : null,
        }
      : null,
});

const toIkan = (row: IkanRow): Ikan => ({
  id: row.id,
  kolamId: row.kolam_id,
  varietas: row.varietas,
  ukuranCm: Number(row.ukuran_cm), // kolom numeric bisa datang sebagai string
  jumlah: Number(row.jumlah),
  kondisi: row.kondisi,
  fotoPath: row.foto_path ?? null,
  sertifikat: row.sertifikat_path
    ? {
        path: row.sertifikat_path,
        nama: row.sertifikat_nama ?? "Sertifikat",
        mimeType: row.sertifikat_mime ?? "application/pdf",
      }
    : null,
});

const kolamPayload = (input: KolamInput) => ({
  nama: input.nama,
  jenis: input.jenis,
  kapasitas: input.kapasitas,
  status: input.status,
});

const ikanPayload = (input: IkanInput) => ({
  kolam_id: input.kolamId,
  varietas: input.varietas,
  ukuran_cm: input.ukuranCm,
  jumlah: input.jumlah,
  kondisi: input.kondisi,
});

// ── KOLAM ────────────────────────────────────────────────────────────────

export async function fetchKolam(): Promise<Kolam[]> {
  const { data, error } = await supabase
    .from("kolam")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as KolamRow[]).map(toKolam);
}

export async function insertKolam(input: KolamInput): Promise<Kolam> {
  const { data, error } = await supabase
    .from("kolam")
    .insert(kolamPayload(input))
    .select()
    .single();
  if (error) throw new Error(error.message);
  return toKolam(data as KolamRow);
}

export async function updateKolamRow(id: string, input: KolamInput): Promise<void> {
  const { error } = await supabase.from("kolam").update(kolamPayload(input)).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Simpan (atau hapus jika null) koordinat GPS kolam. */
export async function updateLokasiKolamRow(
  id: string,
  lokasi: LokasiKolam | null,
): Promise<void> {
  const { error } = await supabase
    .from("kolam")
    .update({
      latitude: lokasi?.latitude ?? null,
      longitude: lokasi?.longitude ?? null,
      akurasi_m: lokasi?.akurasiM ?? null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteKolamRow(id: string): Promise<void> {
  const { error } = await supabase.from("kolam").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ── IKAN ─────────────────────────────────────────────────────────────────

export async function fetchIkan(): Promise<Ikan[]> {
  const { data, error } = await supabase
    .from("ikan")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as IkanRow[]).map(toIkan);
}

export async function insertIkan(input: IkanInput): Promise<Ikan> {
  const { data, error } = await supabase
    .from("ikan")
    .insert(ikanPayload(input))
    .select()
    .single();
  if (error) throw new Error(error.message);
  return toIkan(data as IkanRow);
}

export async function updateIkanRow(id: string, input: IkanInput): Promise<void> {
  const { error } = await supabase.from("ikan").update(ikanPayload(input)).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Simpan (atau hapus jika null) path foto ikan di Supabase Storage. */
export async function updateFotoIkanRow(id: string, fotoPath: string | null): Promise<void> {
  const { error } = await supabase.from("ikan").update({ foto_path: fotoPath }).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Simpan (atau hapus jika null) metadata sertifikat ikan. */
export async function updateSertifikatIkanRow(
  id: string,
  sertifikat: SertifikatIkan | null,
): Promise<void> {
  const { error } = await supabase
    .from("ikan")
    .update({
      sertifikat_path: sertifikat?.path ?? null,
      sertifikat_nama: sertifikat?.nama ?? null,
      sertifikat_mime: sertifikat?.mimeType ?? null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteIkanRow(id: string): Promise<void> {
  const { error } = await supabase.from("ikan").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
