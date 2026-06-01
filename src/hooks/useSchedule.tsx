"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createDefaultCategories } from "@/constants/categories";
import { DEFAULT_SETTINGS } from "@/constants/settings";
import { useAuth } from "@/hooks/useAuth";
import { compareTasksByTime } from "@/lib/date";
import { backupRepository, categoryRepository, resetLocalData, settingsRepository, syncMetadataRepository, taskRepository } from "@/lib/storage/repositories";
import { createTasksFromDraft, getTaskIdsForScope, updateTaskCollection } from "@/lib/tasks/recurrence";
import { createBackup } from "@/lib/backup";
import { getSupabaseClient } from "@/lib/supabase/client";
import { categoryFromRemote, type RemoteCategory, type RemoteTask, taskFromRemote } from "@/lib/supabase/mappers";
import { enqueueSyncItem } from "@/lib/sync/syncQueue";
import { flushSyncQueue, importLocalDataToAccount, pullRemoteData } from "@/lib/sync/syncService";
import type { AppSettings, Category, RecurrenceScope, ScheduleTask, SyncStatus, TaskDraft } from "@/types";

interface ScheduleContextValue {
  tasks: ScheduleTask[];
  categories: Category[];
  settings: AppSettings;
  loading: boolean;
  storageError?: string;
  syncStatus: SyncStatus;
  migrationNeeded: boolean;
  createTask: (draft: TaskDraft) => Promise<void>;
  updateTask: (task: ScheduleTask, draft: TaskDraft, scope: RecurrenceScope) => Promise<void>;
  deleteTask: (task: ScheduleTask, scope: RecurrenceScope) => Promise<void>;
  toggleTask: (task: ScheduleTask) => Promise<void>;
  saveCategory: (category: Category) => Promise<void>;
  deleteCategory: (categoryId: string, replacementCategoryId?: string) => Promise<void>;
  saveSettings: (settings: AppSettings) => Promise<void>;
  eraseLocalData: () => Promise<void>;
  syncNow: () => Promise<void>;
  resolveLocalMigration: (action: "import" | "skip") => Promise<void>;
  reloadLocalData: () => Promise<void>;
}

const ScheduleContext = createContext<ScheduleContextValue | undefined>(undefined);

function applyTheme(theme: AppSettings["theme"]): void {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem("meu-cronograma.theme", theme);
}

export function ScheduleProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<ScheduleTask[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string>();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [migrationNeeded, setMigrationNeeded] = useState(false);

  const handleStorageError = useCallback((error: unknown) => {
    console.error(error);
    setStorageError("Não foi possível salvar os dados locais. Verifique as permissões do navegador.");
  }, []);

  const reloadLocalData = useCallback(async () => {
    const [storedTasks, storedCategories, storedSettings] = await Promise.all([
      taskRepository.list(),
      categoryRepository.list(),
      settingsRepository.get(),
    ]);
    setTasks(storedTasks.filter((task) => !task.deletedAt).map(normalizeTask).sort(compareTasksByTime));
    setCategories(storedCategories.filter((category) => !category.deletedAt).map(normalizeCategory).sort(compareCategoriesByOrder));
    const normalizedSettings = { ...DEFAULT_SETTINGS, ...storedSettings };
    setSettings(normalizedSettings);
    applyTheme(normalizedSettings.theme);
    setStorageError(undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(reloadLocalData)
      .catch((error: unknown) => {
        if (!cancelled) handleStorageError(error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [handleStorageError, reloadLocalData]);

  const syncNow = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client || !user) {
      setSyncStatus("local");
      return;
    }
    if (!navigator.onLine) {
      setSyncStatus("offline");
      return;
    }
    setSyncStatus("syncing");
    try {
      await flushSyncQueue(client, user.id);
      await pullRemoteData(client, user.id);
      await reloadLocalData();
      setSyncStatus("synced");
    } catch (error) {
      console.error(error);
      setSyncStatus("error");
    }
  }, [reloadLocalData, user]);

  useEffect(() => {
    if (!user) {
      queueMicrotask(() => {
        setSyncStatus("local");
        setMigrationNeeded(false);
      });
      return;
    }
    let cancelled = false;
    Promise.all([taskRepository.list(), syncMetadataRepository.get<boolean>(`migration-completed:${user.id}`)])
      .then(([localTasks, migrated]) => {
        if (cancelled) return;
        if (localTasks.some((task) => !task.deletedAt) && !migrated) setMigrationNeeded(true);
        else void syncNow();
      });
    const online = () => void syncNow();
    const offline = () => setSyncStatus("offline");
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      cancelled = true;
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, [syncNow, user]);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || !user) return;
    const channel = client
      .channel(`schedule:${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `user_id=eq.${user.id}` }, (payload) => {
        const task = taskFromRemote(payload.new as RemoteTask);
        void taskRepository.save(task).then(reloadLocalData);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "categories", filter: `user_id=eq.${user.id}` }, (payload) => {
        const category = categoryFromRemote(payload.new as RemoteCategory);
        void categoryRepository.save(category).then(reloadLocalData);
      })
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [reloadLocalData, user]);

  const queueChange = useCallback(async (
    entityType: "task" | "category" | "settings",
    entityId: string,
    operation: "create" | "update" | "delete",
    payload: unknown,
  ) => {
    if (!user) return;
    await enqueueSyncItem(entityType, entityId, operation, payload);
    void syncNow();
  }, [syncNow, user]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      if (settings.theme === "system") applyTheme("system");
    };
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [settings.theme]);

  const createTask = useCallback(async (draft: TaskDraft) => {
    try {
      const createdTasks = createTasksFromDraft(draft);
      await taskRepository.saveMany(createdTasks);
      setTasks((current) => [...current, ...createdTasks].sort(compareTasksByTime));
      await Promise.all(createdTasks.map((task) => queueChange("task", task.id, "create", task)));
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
      throw error;
    }
  }, [handleStorageError, queueChange]);

  const updateTask = useCallback(async (task: ScheduleTask, draft: TaskDraft, scope: RecurrenceScope) => {
    try {
      const updatedTasks = updateTaskCollection(tasks, task, draft, scope);
      await taskRepository.saveMany(updatedTasks);
      setTasks((current) => {
        const updatedById = new Map(updatedTasks.map((item) => [item.id, item]));
        return current.map((item) => updatedById.get(item.id) ?? item).sort(compareTasksByTime);
      });
      await Promise.all(updatedTasks.map((updatedTask) => queueChange("task", updatedTask.id, "update", updatedTask)));
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
      throw error;
    }
  }, [handleStorageError, queueChange, tasks]);

  const deleteTask = useCallback(async (task: ScheduleTask, scope: RecurrenceScope) => {
    try {
      const taskIds = getTaskIdsForScope(tasks, task, scope);
      const timestamp = new Date().toISOString();
      const deletedTasks = tasks.filter((item) => taskIds.includes(item.id)).map((item) => ({ ...item, deletedAt: timestamp, updatedAt: timestamp }));
      await taskRepository.saveMany(deletedTasks);
      const ids = new Set(taskIds);
      setTasks((current) => current.filter((item) => !ids.has(item.id)));
      await Promise.all(deletedTasks.map((deletedTask) => queueChange("task", deletedTask.id, "delete", deletedTask)));
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
      throw error;
    }
  }, [handleStorageError, queueChange, tasks]);

  const toggleTask = useCallback(async (task: ScheduleTask) => {
    const updatedTask = { ...task, completed: !task.completed, completedAt: task.completed ? undefined : new Date().toISOString(), updatedAt: new Date().toISOString() };
    try {
      await taskRepository.save(updatedTask);
      setTasks((current) => current.map((item) => (item.id === task.id ? updatedTask : item)));
      await queueChange("task", updatedTask.id, "update", updatedTask);
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
    }
  }, [handleStorageError, queueChange]);

  const saveCategory = useCallback(async (category: Category) => {
    try {
      await categoryRepository.save(category);
      setCategories((current) => {
        const exists = current.some((item) => item.id === category.id);
        return (exists ? current.map((item) => (item.id === category.id ? category : item)) : [...current, category]).sort(compareCategoriesByOrder);
      });
      await queueChange("category", category.id, "update", category);
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
      throw error;
    }
  }, [handleStorageError, queueChange]);

  const deleteCategory = useCallback(async (categoryId: string, replacementCategoryId?: string) => {
    try {
      const affectedTasks = tasks
        .filter((task) => task.categoryId === categoryId)
        .map((task) => ({ ...task, categoryId: replacementCategoryId, updatedAt: new Date().toISOString() }));
      await taskRepository.saveMany(affectedTasks);
      await Promise.all(affectedTasks.map((affectedTask) => queueChange("task", affectedTask.id, "update", affectedTask)));
      const deletedCategory = categories.find((category) => category.id === categoryId);
      if (deletedCategory) {
        const timestamp = new Date().toISOString();
        const archivedCategory = { ...deletedCategory, deletedAt: timestamp, updatedAt: timestamp };
        await categoryRepository.save(archivedCategory);
        await queueChange("category", categoryId, "delete", archivedCategory);
      }
      setTasks((current) => current.map((task) => (
        task.categoryId === categoryId ? { ...task, categoryId: replacementCategoryId } : task
      )));
      setCategories((current) => current.filter((category) => category.id !== categoryId));
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
      throw error;
    }
  }, [categories, handleStorageError, queueChange, tasks]);

  const saveSettings = useCallback(async (nextSettings: AppSettings) => {
    try {
      await settingsRepository.save(nextSettings);
      setSettings(nextSettings);
      applyTheme(nextSettings.theme);
      await queueChange("settings", crypto.randomUUID(), "update", nextSettings);
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
    }
  }, [handleStorageError, queueChange]);

  const eraseLocalData = useCallback(async () => {
    try {
      await resetLocalData();
      setTasks([]);
      setCategories(createDefaultCategories());
      setSettings(DEFAULT_SETTINGS);
      applyTheme("system");
      setStorageError(undefined);
    } catch (error) {
      handleStorageError(error);
      throw error;
    }
  }, [handleStorageError]);

  const resolveLocalMigration = useCallback(async (action: "import" | "skip") => {
    const client = getSupabaseClient();
    if (!client || !user) return;
    if (action === "import") {
      const backup = await createBackup();
      await backupRepository.save(`pre-migration:${user.id}`, backup);
      await importLocalDataToAccount(client, user.id, backup.tasks, backup.categories);
      window.alert(`Importação concluída: ${backup.tasks.length} tarefas e ${backup.categories.length} categorias adicionadas à conta.`);
    } else {
      await syncMetadataRepository.save(`migration-completed:${user.id}`, true);
    }
    setMigrationNeeded(false);
    await syncNow();
  }, [syncNow, user]);

  const value = useMemo(() => ({
    tasks,
    categories,
    settings,
    loading,
    storageError,
    syncStatus,
    migrationNeeded,
    createTask,
    updateTask,
    deleteTask,
    toggleTask,
    saveCategory,
    deleteCategory,
    saveSettings,
    eraseLocalData,
    syncNow,
    resolveLocalMigration,
    reloadLocalData,
  }), [
    tasks,
    categories,
    settings,
    loading,
    storageError,
    syncStatus,
    migrationNeeded,
    createTask,
    updateTask,
    deleteTask,
    toggleTask,
    saveCategory,
    deleteCategory,
    saveSettings,
    eraseLocalData,
    syncNow,
    resolveLocalMigration,
    reloadLocalData,
  ]);

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}

function normalizeTask(task: ScheduleTask): ScheduleTask {
  return { ...task, reminderEnabled: task.reminderEnabled ?? false };
}

function normalizeCategory(category: Category): Category {
  return { ...category, order: category.order ?? 0, updatedAt: category.updatedAt ?? category.createdAt };
}

function compareCategoriesByOrder(left: Category, right: Category): number {
  return (left.order ?? 0) - (right.order ?? 0) || left.name.localeCompare(right.name);
}

export function useSchedule(): ScheduleContextValue {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error("useSchedule deve ser usado dentro de ScheduleProvider.");
  return context;
}
