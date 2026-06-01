import type { ScheduleTask, TaskDraft } from "@/types";
import { getTimeRangeSegments, segmentsOverlap } from "@/lib/scheduling/clock";

export function detectConflicts(tasks: ScheduleTask[], draft: TaskDraft, ignoredTaskId?: string): ScheduleTask[] {
  if (!draft.hasTime || !draft.startTime || !draft.endTime) return [];
  const draftSegments = getTimeRangeSegments(draft.startTime, draft.endTime);
  return tasks.filter((task) => (
    task.id !== ignoredTaskId
    && !task.deletedAt
    && !task.completed
    && task.date === draft.date
    && task.hasTime
    && Boolean(task.startTime && task.endTime)
    && getTimeRangeSegments(task.startTime!, task.endTime!).some((taskSegment) => (
      draftSegments.some((draftSegment) => segmentsOverlap(taskSegment, draftSegment))
    ))
  ));
}
