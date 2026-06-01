import { todayKey } from "@/lib/date";
import type { ScheduleTask } from "@/types";

export function getOverdueTasks(tasks: ScheduleTask[]): ScheduleTask[] {
  const today = todayKey();
  return tasks.filter((task) => !task.completed && !task.deletedAt && task.date < today);
}
