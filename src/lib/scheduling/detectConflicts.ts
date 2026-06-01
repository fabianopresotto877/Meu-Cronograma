import type { ScheduleTask, TaskDraft } from "@/types";

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function detectConflicts(tasks: ScheduleTask[], draft: TaskDraft, ignoredTaskId?: string): ScheduleTask[] {
  if (!draft.hasTime || !draft.startTime || !draft.endTime) return [];
  const start = toMinutes(draft.startTime);
  const end = toMinutes(draft.endTime);
  return tasks.filter((task) => (
    task.id !== ignoredTaskId
    && !task.deletedAt
    && !task.completed
    && task.date === draft.date
    && task.hasTime
    && Boolean(task.startTime && task.endTime)
    && start < toMinutes(task.endTime!)
    && end > toMinutes(task.startTime!)
  ));
}
