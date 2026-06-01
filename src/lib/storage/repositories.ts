import { createDefaultCategories } from "@/constants/categories";
import { DEFAULT_SETTINGS } from "@/constants/settings";
import { clearStore, deleteMany, deleteValue, getAll, getValue, putMany, putValue, STORES } from "@/lib/storage/db";
import type { AppSettings, BackupData, Category, ScheduleTask, SyncConflict, SyncQueueItem } from "@/types";

export const taskRepository = {
  list: () => getAll<ScheduleTask>(STORES.tasks),
  save: (task: ScheduleTask) => putValue(STORES.tasks, task),
  saveMany: (tasks: ScheduleTask[]) => putMany(STORES.tasks, tasks),
  delete: (id: string) => deleteValue(STORES.tasks, id),
  deleteMany: (ids: string[]) => deleteMany(STORES.tasks, ids),
  clear: () => clearStore(STORES.tasks),
};

export const categoryRepository = {
  list: () => getAll<Category>(STORES.categories),
  save: (category: Category) => putValue(STORES.categories, category),
  saveMany: (categories: Category[]) => putMany(STORES.categories, categories),
  delete: (id: string) => deleteValue(STORES.categories, id),
  clear: () => clearStore(STORES.categories),
};

export const settingsRepository = {
  async get(): Promise<AppSettings> {
    return { ...DEFAULT_SETTINGS, ...(await getValue<AppSettings>(STORES.settings, "app")) };
  },
  save: (settings: AppSettings) => putValue(STORES.settings, settings, "app"),
  clear: () => clearStore(STORES.settings),
};

export const syncQueueRepository = {
  list: () => getAll<SyncQueueItem>(STORES.syncQueue),
  save: (item: SyncQueueItem) => putValue(STORES.syncQueue, item),
  delete: (id: string) => deleteValue(STORES.syncQueue, id),
  clear: () => clearStore(STORES.syncQueue),
};

export const syncMetadataRepository = {
  get: <T>(key: string) => getValue<T>(STORES.syncMetadata, key),
  save: <T>(key: string, value: T) => putValue(STORES.syncMetadata, value, key),
};

export const conflictRepository = {
  list: () => getAll<SyncConflict>(STORES.conflicts),
  save: (conflict: SyncConflict) => putValue(STORES.conflicts, conflict),
};

export const backupRepository = {
  get: (key: string) => getValue<BackupData>(STORES.backups, key),
  save: (key: string, backup: BackupData) => putValue(STORES.backups, backup, key),
};

export async function resetLocalData(): Promise<void> {
  await Promise.all([taskRepository.clear(), categoryRepository.clear(), settingsRepository.clear()]);
  await categoryRepository.saveMany(createDefaultCategories());
  await settingsRepository.save(DEFAULT_SETTINGS);
}
