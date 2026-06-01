import { DEFAULT_SETTINGS } from "@/constants/settings";
import { categoryRepository, settingsRepository, taskRepository } from "@/lib/storage/repositories";
import type { BackupData } from "@/types";

export async function createBackup(): Promise<BackupData> {
  const [tasks, categories, settings] = await Promise.all([
    taskRepository.list(),
    categoryRepository.list(),
    settingsRepository.get(),
  ]);
  return { version: 2, exportedAt: new Date().toISOString(), tasks, categories, settings };
}

export function downloadBackup(backup: BackupData): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `meu-cronograma-backup-${backup.exportedAt.slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function restoreBackup(backup: BackupData): Promise<void> {
  if (backup.version !== 2 || !Array.isArray(backup.tasks) || !Array.isArray(backup.categories)) {
    throw new Error("Arquivo de backup inválido.");
  }
  await Promise.all([
    taskRepository.saveMany(backup.tasks),
    categoryRepository.saveMany(backup.categories),
    settingsRepository.save({ ...DEFAULT_SETTINGS, ...backup.settings }),
  ]);
}
