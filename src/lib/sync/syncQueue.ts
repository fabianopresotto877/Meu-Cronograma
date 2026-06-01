import { syncQueueRepository } from "@/lib/storage/repositories";
import type { SyncQueueItem } from "@/types";

export async function enqueueSyncItem(
  entityType: SyncQueueItem["entityType"],
  entityId: string,
  operation: SyncQueueItem["operation"],
  payload: unknown,
): Promise<void> {
  await syncQueueRepository.save({
    id: crypto.randomUUID(),
    entityType,
    entityId,
    operation,
    payload,
    createdAt: new Date().toISOString(),
    retryCount: 0,
  });
}
