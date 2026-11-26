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
import { Ikan, KondisiIkan, Kolam, StatusKolam } from "../types";

export type KolamInput = Omit<Kolam, "id">;
export type IkanInput = Omit<Ikan, "id">;

interface KolamRow {
  id: string;
  nama: string;
  jenis: string;
  kapasitas: number;
  status: StatusKolam;
}

interface IkanRow {
  id: string;
  kolam_id: string;
  varietas: string;
  ukuran_cm: number;
  jumlah: number;
  kondisi: KondisiIkan;
}

const toKolam = (row: KolamRow): Kolam => ({
  id: row.id,
  nama: row.nama,
  jenis: row.jenis,
  kapasitas: Number(row.kapasitas),
  status: row.status,
});

const toIkan = (row: IkanRow): Ikan => ({
  id: row.id,
  kolamId: row.kolam_id,
  varietas: row.varietas,
  ukuranCm: Number(row.ukuran_cm), // kolom numeric bisa datang sebagai string
  jumlah: Number(row.jumlah),
  kondisi: row.kondisi,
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

export async function deleteIkanRow(id: string): Promise<void> {
  const { error } = await supabase.from("ikan").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
