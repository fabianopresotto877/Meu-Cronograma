import type { SupabaseClient } from "@supabase/supabase-js";
import { categoryFromRemote, categoryToRemote, settingsFromRemote, settingsToRemote, taskFromRemote, taskToRemote } from "@/lib/supabase/mappers";
import {
  categoryRepository,
  settingsRepository,
  syncMetadataRepository,
  syncQueueRepository,
  taskRepository,
} from "@/lib/storage/repositories";
import type { AppSettings, Category, ScheduleTask, SyncQueueItem } from "@/types";

async function pushItem(client: SupabaseClient, userId: string, item: SyncQueueItem): Promise<void> {
  if (item.entityType === "task") {
    const task = item.payload as ScheduleTask;
    const { error } = await client.from("tasks").upsert(taskToRemote(task, userId));
    if (error) throw error;
  }
  if (item.entityType === "category") {
    const category = item.payload as Category;
    const { error } = await client.from("categories").upsert(categoryToRemote(category, userId));
    if (error) throw error;
  }
  if (item.entityType === "settings") {
    const { error } = await client.from("sync_metadata").upsert({
      id: item.entityId,
      device_id: getDeviceId(),
      ...settingsToRemote(item.payload as AppSettings, userId),
    }, { onConflict: "user_id,device_id" });
    if (error) throw error;
  }
}

export function getDeviceId(): string {
  const key = "meu-cronograma.device-id";
  const current = localStorage.getItem(key);
  if (current) return current;
  const created = crypto.randomUUID();
  localStorage.setItem(key, created);
  return created;
}

export async function flushSyncQueue(client: SupabaseClient, userId: string): Promise<void> {
  const queue = await syncQueueRepository.list();
  for (const item of queue.sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    try {
      await pushItem(client, userId, item);
      await syncQueueRepository.delete(item.id);
    } catch (error) {
      await syncQueueRepository.save({
        ...item,
        retryCount: item.retryCount + 1,
        lastError: error instanceof Error ? error.message : "Erro de sincronização.",
      });
      throw error;
    }
  }
}

export async function pullRemoteData(client: SupabaseClient, userId: string): Promise<void> {
  const [taskResult, categoryResult, metadataResult] = await Promise.all([
    client.from("tasks").select("*").eq("user_id", userId),
    client.from("categories").select("*").eq("user_id", userId),
    client.from("sync_metadata").select("app_settings").eq("user_id", userId).eq("device_id", getDeviceId()).maybeSingle(),
  ]);
  if (taskResult.error) throw taskResult.error;
  if (categoryResult.error) throw categoryResult.error;
  if (metadataResult.error) throw metadataResult.error;

  const remoteTasks = (taskResult.data ?? []).map(taskFromRemote);
  const remoteCategories = (categoryResult.data ?? []).map(categoryFromRemote);
  await taskRepository.saveMany(remoteTasks);
  await categoryRepository.saveMany(remoteCategories);
  if (metadataResult.data?.app_settings) {
    await settingsRepository.save(settingsFromRemote(metadataResult.data.app_settings));
  }
  await syncMetadataRepository.save(`last-sync:${userId}`, new Date().toISOString());
}

export async function importLocalDataToAccount(
  client: SupabaseClient,
  userId: string,
  tasks: ScheduleTask[],
  categories: Category[],
): Promise<void> {
  const idMap = new Map<string, string>();
  const normalizedCategories = categories.map((category) => {
    const id = isUuid(category.id) && !category.id.startsWith("00000000-0000-4000-8000-") ? category.id : crypto.randomUUID();
    idMap.set(category.id, id);
    return { ...category, id, updatedAt: category.updatedAt ?? category.createdAt };
  });
  const normalizedTasks = tasks.map((task) => ({
    ...task,
    reminderEnabled: task.reminderEnabled ?? false,
    categoryId: task.categoryId ? idMap.get(task.categoryId) ?? task.categoryId : undefined,
  }));
  if (normalizedCategories.length > 0) {
    const { error } = await client.from("categories").upsert(normalizedCategories.map((category) => categoryToRemote(category, userId)));
    if (error) throw error;
  }
  if (normalizedTasks.length > 0) {
    const { error } = await client.from("tasks").upsert(normalizedTasks.map((task) => taskToRemote(task, userId)));
    if (error) throw error;
  }
  await Promise.all([categoryRepository.saveMany(normalizedCategories), taskRepository.saveMany(normalizedTasks)]);
  await syncMetadataRepository.save(`migration-completed:${userId}`, true);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
