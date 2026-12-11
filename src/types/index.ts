export type StatusKolam = "Aktif" | "Perawatan" | "Kosong";

export type KondisiIkan = "Sehat" | "Karantina" | "Sakit";

/** Modul 5 (expo-location): titik GPS tempat kolam berada. */
export interface LokasiKolam {
  latitude: number;
  longitude: number;
  akurasiM: number | null; // radius ketidakpastian dalam meter (null jika tidak tersedia)
}

/** Modul 5 (expo-document-picker): berkas sertifikat ikan di Supabase Storage. */
export interface SertifikatIkan {
  path: string; // path file di bucket koi-files
  nama: string; // nama asli file (untuk ditampilkan)
  mimeType: string; // application/pdf atau image/*
}

/** Modul 5 (expo-notifications): satu jadwal pengingat pakan harian. */
export interface PengingatPakan {
  id: string; // identifier notifikasi terjadwal dari OS
  jam: number; // 0-23
  menit: number; // 0-59
}

export interface Kolam {
  id: string;
  nama: string; // Contoh: "Kolam A1", "Kolam Karantina"
  jenis: string; // Contoh: "Semen", "Terpal", "Filtrasi"
  kapasitas: number; // Dalam liter / ekor
  status: StatusKolam;
  lokasi?: LokasiKolam | null; // null / undefined = lokasi belum ditandai
}

export interface Ikan {
  id: string;
  kolamId: string; // Relasi ke Kolam.id
  varietas: string; // Contoh: "Kohaku", "Taisho Sanke", "Showa"
  ukuranCm: number;
  jumlah: number;
  kondisi: KondisiIkan;
  fotoPath?: string | null; // Modul 5 (expo-camera): path file di Supabase Storage, null = belum ada foto
  sertifikat?: SertifikatIkan | null; // Modul 5 (expo-document-picker): null = belum ada sertifikat
}

export * from "./todo";
