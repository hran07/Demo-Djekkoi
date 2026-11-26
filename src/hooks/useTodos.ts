import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { useAuth } from "../context/AuthContext";
import * as todoApi from "../services/todoApi";
import * as todoStorage from "../services/todoStorage";
import { SyncStatus, Todo, TodoPeriod } from "../types/todo";
import { getPeriodKey, isTodoDone } from "../utils/todoPeriod";

export interface UseTodosReturn {
  todos: Todo[];
  currentTodos: Todo[];
  status: "loading" | "success" | "error";
  syncStatus: SyncStatus;
  period: TodoPeriod;
  setPeriod: (p: TodoPeriod) => void;
  currentDate: Date;
  harianCount: number;
  mingguanCount: number;
  completedCount: number;
  totalCount: number;
  uncompletedCount: number;
  progressPercent: number;
  reload: (forceRemote?: boolean) => Promise<void>;
  add: (title: string, period: TodoPeriod) => Promise<Todo>;
  edit: (id: string, title: string, period: TodoPeriod) => Promise<Todo>;
  toggle: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  testConnection: () => void;
}

export function useTodos(): UseTodosReturn {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [period, setPeriod] = useState<TodoPeriod>("harian");
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  const abortControllerRef = useRef<AbortController | null>(null);
  const { user } = useAuth();
  const storageId = user?.id ?? "anon";

  /**
   * Memuat todo milik akun yang sedang login, HANYA dari penyimpanan HP.
   * - Data default (seed) dibuat sekali saja, saat akun belum pernah punya data.
   * - Kalau user menghapus semua todo, daftar kosong tetap kosong (tidak di-seed ulang).
   * - Tidak lagi menarik/menggabungkan data dari DummyJSON.
   */
  const loadTodos = useCallback(async () => {
    try {
      setCurrentDate(new Date());
      await todoStorage.removeLegacyTodos();

      let data = await todoStorage.loadLocalTodos(storageId);
      if (data === null) {
        data = todoStorage.getDefaultSeedTodos();
        await todoStorage.saveLocalTodos(storageId, data);
      }

      setTodos(data);
      setStatus("success");
      setSyncStatus("local");
    } catch (err) {
      console.error("[useTodos] Error saat memuat todo:", err);
      setStatus("error");
      setSyncStatus("local");
    }
  }, [storageId]);

  // Muat ulang setiap kali akun berganti
  useEffect(() => {
    setStatus("loading");
    setTodos([]);
    loadTodos();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadTodos]);

  // Periksa koneksi secara manual (bisa dipicu oleh klik pada pill status)
  const testConnection = useCallback(() => {
    setSyncStatus("syncing");

    todoApi
      .checkApiConnection(5000)
      .then((ok) => {
        return todoApi.pingApiLatency();
      })
      .then(({ latencyMs }) => {
        setSyncStatus("synced");
        Alert.alert(
          "Koneksi API Tersedia",
          `Terhubung ke DummyJSON Todo API.\nLatensi server: ${latencyMs} ms.`,
        );
      })
      .catch((err) => {
        setSyncStatus("local");
        Alert.alert(
          "Mode Offline / Lokal",
          `Tidak dapat terhubung ke server (${err.message || "Error"}).\nAplikasi tetap berfungsi normal menggunakan data lokal.`,
        );
      });
  }, []);

  const add = useCallback(
    async (title: string, p: TodoPeriod): Promise<Todo> => {
      const cleanTitle = await todoApi.validateTodoTitle(title);

      const newTodo: Todo = {
        id: todoStorage.generateTodoId(),
        title: cleanTitle,
        completed: false,
        period: p,
        lastCompletedKey: null,
        createdAt: new Date().toISOString(),
      };

      const nextTodos = [newTodo, ...todos];
      setTodos(nextTodos);
      await todoStorage.saveLocalTodos(storageId, nextTodos);

      todoApi
        .createTodoOnApi(
          {
            todo: cleanTitle,
            completed: false,
            userId: 1,
          },
          abortControllerRef.current?.signal,
        )
        .then((remoteRes) => {
          console.log(
            "[useTodos] POST berhasil ke DummyJSON, remoteId:",
            remoteRes.id,
          );
          newTodo.remoteId = remoteRes.id;
          const updated = nextTodos.map((t) =>
            t.id === newTodo.id ? newTodo : t,
          );
          setTodos(updated);
          todoStorage.saveLocalTodos(storageId, updated);
          setSyncStatus("synced");
        })
        .catch((error) => {
          console.warn(
            "[useTodos] POST ke server gagal, tetap tersimpan di lokal:",
            error.message,
          );
          setSyncStatus("local");
        });

      return newTodo;
    },
    [todos, storageId],
  );

  const edit = useCallback(
    async (
      id: string,
      newTitle: string,
      newPeriod: TodoPeriod,
    ): Promise<Todo> => {
      const cleanTitle = await todoApi.validateTodoTitle(newTitle);

      const target = todos.find((t) => t.id === id);
      if (!target) throw new Error("Todo tidak ditemukan");

      const updatedTodo: Todo = {
        ...target,
        title: cleanTitle,
        period: newPeriod,
      };

      const nextTodos = todos.map((t) => (t.id === id ? updatedTodo : t));
      setTodos(nextTodos);
      await todoStorage.saveLocalTodos(storageId, nextTodos);

      if (updatedTodo.remoteId !== undefined && updatedTodo.remoteId <= 200) {
        todoApi
          .patchTodoOnApi(updatedTodo.remoteId, { todo: cleanTitle })
          .then(() => {
            console.log(
              `[useTodos] PATCH todo #${updatedTodo.remoteId} berhasil`,
            );
            setSyncStatus("synced");
          })
          .catch((err) => {
            console.warn(
              "[useTodos] PATCH gagal, tetap disimpan di lokal:",
              err.message,
            );
            setSyncStatus("local");
          });
      }

      return updatedTodo;
    },
    [todos, storageId],
  );

  const toggle = useCallback(
    async (id: string) => {
      const target = todos.find((t) => t.id === id);
      if (!target) return;

      const currentPeriodKey = getPeriodKey(target.period, currentDate);
      const isCurrentlyDone = target.lastCompletedKey === currentPeriodKey;

      const newLastCompletedKey = isCurrentlyDone ? null : currentPeriodKey;
      const nextCompleted = !isCurrentlyDone;

      const updatedTodo: Todo = {
        ...target,
        completed: nextCompleted,
        lastCompletedKey: newLastCompletedKey,
      };

      const nextTodos = todos.map((t) => (t.id === id ? updatedTodo : t));
      setTodos(nextTodos);
      await todoStorage.saveLocalTodos(storageId, nextTodos);

      if (updatedTodo.remoteId !== undefined && updatedTodo.remoteId <= 200) {
        todoApi
          .patchTodoOnApi(updatedTodo.remoteId, { completed: nextCompleted })
          .then(() => {
            console.log(
              `[useTodos] PATCH status todo #${updatedTodo.remoteId} berhasil`,
            );
            setSyncStatus("synced");
          })
          .catch((err) => {
            console.warn(
              "[useTodos] Gagal PATCH status ke server, data lokal aman:",
              err.message,
            );
            setSyncStatus("local");
          });
      }
    },
    [todos, currentDate, storageId],
  );

  const remove = useCallback(
    async (id: string) => {
      const target = todos.find((t) => t.id === id);
      const nextTodos = todos.filter((t) => t.id !== id);
      setTodos(nextTodos);
      await todoStorage.saveLocalTodos(storageId, nextTodos);

      if (target && target.remoteId !== undefined && target.remoteId <= 200) {
        todoApi
          .deleteTodoOnApi(target.remoteId)
          .then((res) => {
            console.log(
              `[useTodos] DELETE todo #${target.remoteId} berhasil:`,
              res.isDeleted,
            );
            setSyncStatus("synced");
          })
          .catch((err) => {
            console.warn("[useTodos] DELETE server gagal:", err.message);
            setSyncStatus("local");
          });
      }
    },
    [todos, storageId],
  );

  const currentTodos = useMemo(
    () => todos.filter((t) => t.period === period),
    [todos, period],
  );

  const harianCount = useMemo(
    () => todos.filter((t) => t.period === "harian").length,
    [todos],
  );

  const mingguanCount = useMemo(
    () => todos.filter((t) => t.period === "mingguan").length,
    [todos],
  );

  const completedCount = useMemo(
    () => currentTodos.filter((t) => isTodoDone(t, currentDate)).length,
    [currentTodos, currentDate],
  );

  const totalCount = currentTodos.length;
  const uncompletedCount = totalCount - completedCount;
  const progressPercent =
    totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return {
    todos,
    currentTodos,
    status,
    syncStatus,
    period,
    setPeriod,
    currentDate,
    harianCount,
    mingguanCount,
    completedCount,
    totalCount,
    uncompletedCount,
    progressPercent,
    reload: loadTodos,
    add,
    edit,
    toggle,
    remove,
    testConnection,
  };
}
