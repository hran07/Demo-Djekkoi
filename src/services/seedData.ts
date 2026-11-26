/**
 * Mengisi data contoh (kolam + ikan) ke akun yang sedang login.
 * Memakai data dari src/data/mockData.ts. Baris dimiliki user yang login:
 * user_id terisi otomatis oleh database (default auth.uid()) dan RLS.
 */
import { supabase } from '../lib/supabase';
import { MOCK_IKAN, MOCK_KOLAM } from '../data/mockData';

export async function seedContohData(): Promise<void> {
  // 1. Masukkan kolam, lalu ambil UUID yang dibuat database
  const { data: kolamBaru, error: kolamError } = await supabase
    .from('kolam')
    .insert(
      MOCK_KOLAM.map((k) => ({
        nama: k.nama,
        jenis: k.jenis,
        kapasitas: k.kapasitas,
        status: k.status,
      })),
    )
    .select('id');
  if (kolamError) throw kolamError;
  if (!kolamBaru || kolamBaru.length !== MOCK_KOLAM.length) {
    throw new Error('Data kolam contoh tidak lengkap.');
  }

  // 2. Petakan id mock ("k1", ...) ke UUID baru. Urutan insert dipertahankan.
  const idBaru = new Map<string, string>();
  MOCK_KOLAM.forEach((k, index) => idBaru.set(k.id, kolamBaru[index].id as string));

  // 3. Masukkan ikan dengan kolam_id yang sudah dipetakan
  const { error: ikanError } = await supabase.from('ikan').insert(
    MOCK_IKAN.flatMap((i) => {
      const kolamId = idBaru.get(i.kolamId);
      return kolamId
        ? [
            {
              kolam_id: kolamId,
              varietas: i.varietas,
              ukuran_cm: i.ukuranCm,
              jumlah: i.jumlah,
              kondisi: i.kondisi,
            },
          ]
        : [];
    }),
  );
  if (ikanError) throw ikanError;
}
