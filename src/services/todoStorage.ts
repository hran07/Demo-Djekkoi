import AsyncStorage from "@react-native-async-storage/async-storage";
import { Todo } from "../types/todo";

/** Key lama (global, dipakai semua akun). Hanya dipertahankan untuk dibersihkan. */
export const LEGACY_STORAGE_KEY_TODOS = "djekkoi.todos.v1";

/** Key per akun: tiap user punya data todo sendiri di HP ini. */
export const todosKey = (userId: string): string =>
  `djekkoi.todos.v2:${userId}`;

/**
 * ID generator sederhana dan unik untuk item Todo
 */
export const generateTodoId = (): string =>
  `t_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

/**
 * Data awal (seeding) lokal ketika storage masih kosong
 * Berisi tugas-tugas perawatan kolam dan ikan koi yang realistis
 */
export function getDefaultSeedTodos(): Todo[] {
  const now = new Date().toISOString();
  return [
    {
      id: generateTodoId(),
      title: "Beri pakan ikan pagi",
      completed: true,
      period: "harian",
      lastCompletedKey: null, // akan diatur di hook jika perlu
      createdAt: now,
    },
    {
      id: generateTodoId(),
      title: "Beri pakan ikan sore",
      completed: false,
      period: "harian",
      lastCompletedKey: null,
      createdAt: now,
    },
    {
      id: generateTodoId(),
      title: "Cek kondisi dan kejernihan air",
      completed: true,
      period: "harian",
      lastCompletedKey: null,
      createdAt: now,
    },
    {
      id: generateTodoId(),
      title: "Hitung ikan di Kolam Karantina",
      completed: true,
      period: "harian",
      lastCompletedKey: null,
      createdAt: now,
    },
    {
      id: generateTodoId(),
      title: "Cek pompa dan aerator",
      completed: false,
      period: "harian",
      lastCompletedKey: null,
      createdAt: now,
    },
    {
      id: generateTodoId(),
      title: "Ganti sebagian air kolam",
      completed: false,
      period: "mingguan",
      lastCompletedKey: null,
      createdAt: now,
    },
    {
      id: generateTodoId(),
      title: "Bersihkan filter kolam",
      completed: true,
      period: "mingguan",
      lastCompletedKey: null,
      createdAt: now,
    },
    {
      id: generateTodoId(),
      title: "Cek pH dan suhu air",
      completed: false,
      period: "mingguan",
      lastCompletedKey: null,
      createdAt: now,
    },
  ];
}

/**
 * Membaca todo milik satu akun.
 * - null = akun ini BELUM PERNAH punya data (pertama kali) -> boleh di-seed
 * - []   = user memang sudah menghapus semuanya -> biarkan kosong
 */
export async function loadLocalTodos(userId: string): Promise<Todo[] | null> {
  try {
    const raw = await AsyncStorage.getItem(todosKey(userId));
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("[todoStorage] Gagal membaca data lokal:", error);
    return [];
  }
}

/** Menyimpan seluruh daftar Todo milik satu akun (array kosong tetap disimpan). */
export async function saveLocalTodos(
  userId: string,
  todos: Todo[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(todosKey(userId), JSON.stringify(todos));
  } catch (error) {
    console.error("[todoStorage] Gagal menyimpan data lokal:", error);
    throw error;
  }
}

/** Menghapus key storage milik satu akun (untuk reset manual). */
export async function clearLocalTodos(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(todosKey(userId));
  } catch (error) {
    console.error("[todoStorage] Gagal menghapus storage:", error);
  }
}

/** Bersihkan sisa data lama yang dipakai bersama semua akun (aman dipanggil berulang). */
export async function removeLegacyTodos(): Promise<void> {
  try {
    await AsyncStorage.removeItem(LEGACY_STORAGE_KEY_TODOS);
  } catch {
    // abaikan
  }
}
