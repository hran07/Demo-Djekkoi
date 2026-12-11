/**
 * Modul 5 (expo-notifications): pengingat pakan harian per kolam.
 *
 * - Memakai NOTIFIKASI LOKAL: dijadwalkan dan dikirim oleh sistem operasi di
 *   perangkat, tanpa server / push token.
 * - Sumber data adalah daftar notifikasi terjadwal milik OS
 *   (getAllScheduledNotificationsAsync). Info kolam, user, jam, dan menit
 *   disimpan di `content.data`, jadi tidak perlu tabel database tambahan.
 * - Setiap pengingat ditandai userId, supaya akun lain di perangkat yang sama
 *   tidak ikut melihat / mengubah jadwal.
 * - Web tidak mendukung notifikasi terjadwal: semua fungsi aman dipanggil
 *   (tidak melakukan apa-apa).
 */
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { COLORS } from "../constants/theme";
import { PengingatPakan } from "../types";

export const PENGINGAT_DIDUKUNG = Platform.OS !== "web";

/** Penanda di content.data agar pengingat pakan bisa dibedakan dari notifikasi lain. */
export const JENIS_PENGINGAT_PAKAN = "pengingat-pakan";
const CHANNEL_PAKAN = "pengingat-pakan";

export type HasilIzin = "granted" | "denied" | "blocked";

/** Bentuk data yang disimpan di dalam notifikasi (content.data). */
export interface DataPengingat {
  jenis: typeof JENIS_PENGINGAT_PAKAN;
  userId: string;
  kolamId: string;
  jam: number;
  menit: number;
}

/**
 * Atur perilaku notifikasi saat aplikasi sedang dibuka (foreground).
 * Tanpa handler ini, notifikasi yang tiba saat app terbuka tidak ditampilkan.
 * Dipanggil sekali di src/app/_layout.tsx.
 */
export function aturPenangananNotifikasi(): void {
  if (!PENGINGAT_DIDUKUNG) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Android 8+: notifikasi wajib punya channel. Android 13+: channel dibuat SEBELUM meminta izin. */
async function siapkanChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  // Tidak fatal: di Expo Go pembuatan channel kadang gagal (NullPointerException native).
  // Jika gagal, expo-notifications memakai channel bawaan sehingga notifikasi tetap muncul.
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_PAKAN, {
      name: "Pengingat Pakan",
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: COLORS.accent,
    });
  } catch (e) {
    console.warn("[pengingatPakan] Gagal membuat channel, pakai channel bawaan:", e);
  }
}

/**
 * Pastikan izin notifikasi: cek dulu, minta hanya jika belum diputuskan.
 * - "granted": boleh menjadwalkan
 * - "denied" : ditolak, tapi sistem masih boleh menanyakan lagi
 * - "blocked": ditolak permanen, user harus ke pengaturan perangkat
 */
export async function pastikanIzinNotifikasi(): Promise<HasilIzin> {
  await siapkanChannel();
  let izin = await Notifications.getPermissionsAsync();
  if (!izin.granted && izin.canAskAgain) {
    izin = await Notifications.requestPermissionsAsync();
  }
  if (izin.granted) return "granted";
  return izin.canAskAgain ? "denied" : "blocked";
}

/** Ambil DataPengingat dari sebuah notifikasi terjadwal; null jika bukan pengingat pakan. */
export function bacaDataPengingat(data: unknown): DataPengingat | null {
  if (typeof data !== "object" || data === null) return null;
  const d = data as Record<string, unknown>;
  if (
    d.jenis !== JENIS_PENGINGAT_PAKAN ||
    typeof d.userId !== "string" ||
    typeof d.kolamId !== "string" ||
    typeof d.jam !== "number" ||
    typeof d.menit !== "number"
  ) {
    return null;
  }
  return {
    jenis: JENIS_PENGINGAT_PAKAN,
    userId: d.userId,
    kolamId: d.kolamId,
    jam: d.jam,
    menit: d.menit,
  };
}

/** Daftar pengingat milik user untuk satu kolam, urut dari jam paling pagi. */
export async function daftarPengingat(userId: string, kolamId: string): Promise<PengingatPakan[]> {
  if (!PENGINGAT_DIDUKUNG) return [];
  const semua = await Notifications.getAllScheduledNotificationsAsync();
  const hasil: PengingatPakan[] = [];
  for (const n of semua) {
    const data = bacaDataPengingat(n.content.data);
    if (data && data.userId === userId && data.kolamId === kolamId) {
      hasil.push({ id: n.identifier, jam: data.jam, menit: data.menit });
    }
  }
  return hasil.sort((a, b) => a.jam * 60 + a.menit - (b.jam * 60 + b.menit));
}

/** Jadwalkan pengingat yang berulang SETIAP HARI pada jam:menit tertentu. */
export async function jadwalkanPengingat(params: {
  userId: string;
  kolamId: string;
  kolamNama: string;
  jam: number;
  menit: number;
}): Promise<string> {
  const { userId, kolamId, kolamNama, jam, menit } = params;
  const data: DataPengingat = { jenis: JENIS_PENGINGAT_PAKAN, userId, kolamId, jam, menit };
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Waktunya memberi pakan",
      body: `Jangan lupa beri pakan ikan di ${kolamNama}.`,
      data: { ...data },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: jam,
      minute: menit,
      channelId: CHANNEL_PAKAN,
    },
  });
}

export async function batalkanPengingat(id: string): Promise<void> {
  if (!PENGINGAT_DIDUKUNG) return;
  await Notifications.cancelScheduledNotificationAsync(id);
}

/** Batalkan semua pengingat sebuah kolam. BEST-EFFORT: tidak pernah melempar error. */
export async function batalkanPengingatKolam(userId: string, kolamId: string): Promise<void> {
  if (!PENGINGAT_DIDUKUNG) return;
  try {
    const daftar = await daftarPengingat(userId, kolamId);
    await Promise.all(daftar.map((p) => Notifications.cancelScheduledNotificationAsync(p.id)));
  } catch (e) {
    console.warn("[pengingatPakan] Gagal membatalkan pengingat kolam:", e);
  }
}

/** Batalkan semua pengingat milik user (dipakai saat logout). BEST-EFFORT. */
export async function batalkanPengingatUser(userId: string): Promise<void> {
  if (!PENGINGAT_DIDUKUNG) return;
  try {
    const semua = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      semua
        .filter((n) => bacaDataPengingat(n.content.data)?.userId === userId)
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
  } catch (e) {
    console.warn("[pengingatPakan] Gagal membatalkan pengingat user:", e);
  }
}
