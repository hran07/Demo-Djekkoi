/**
 * Modul 5 (expo-notifications): saat user mengetuk notifikasi pengingat pakan,
 * buka halaman detail kolam yang dimaksud.
 * Versi web ada di useBukaDariNotifikasi.web.ts (tidak melakukan apa-apa).
 */
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { bacaDataPengingat } from "../services/pengingatPakan";

export function useBukaDariNotifikasi(userId: string | null) {
  const router = useRouter();
  // undefined = belum tahu, null = belum ada respons, objek = respons terakhir
  const respons = Notifications.useLastNotificationResponse();
  // Notifikasi harian memakai identifier yang sama, jadi kunci ditambah waktu tiba.
  const sudahDitangani = useRef<string | null>(null);

  useEffect(() => {
    if (!respons || !userId) return;
    if (respons.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const kunci = `${respons.notification.request.identifier}-${respons.notification.date}`;
    if (sudahDitangani.current === kunci) return;
    sudahDitangani.current = kunci;

    const data = bacaDataPengingat(respons.notification.request.content.data);
    if (!data || data.userId !== userId) return; // bukan pengingat pakan / milik akun lain
    router.push({ pathname: "/kolam/[id]", params: { id: data.kolamId } });
  }, [respons, userId, router]);
}
