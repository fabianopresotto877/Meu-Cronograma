import { addDays, differenceInCalendarDays } from "date-fns";
import { dateToLocalKey, localKeyToDate } from "@/lib/date";
import type { RecurrenceScope, ScheduleTask, TaskDraft } from "@/types";

const RECURRENCE_DAYS = 366;

function createId(): string {
  return crypto.randomUUID();
}

function matchesRecurrence(date: Date, draft: TaskDraft): boolean {
  const dayDifference = differenceInCalendarDays(date, localKeyToDate(draft.date));

  if (draft.recurrenceType === "daily") return true;
  if (draft.recurrenceType === "weekly") return dayDifference % 7 === 0;
  if (draft.recurrenceType === "custom_weekdays") return draft.recurrenceWeekdays?.includes(date.getDay()) ?? false;
  return dayDifference === 0;
}

export function createTasksFromDraft(draft: TaskDraft): ScheduleTask[] {
  const timestamp = new Date().toISOString();
  const recurrenceGroupId = draft.recurrenceType === "none" ? undefined : createId();
  const firstDate = localKeyToDate(draft.date);
  const daysToCheck = draft.recurrenceType === "none" ? 0 : RECURRENCE_DAYS;
  const tasks: ScheduleTask[] = [];

  for (let offset = 0; offset <= daysToCheck; offset += 1) {
    const date = addDays(firstDate, offset);
    if (!matchesRecurrence(date, draft)) continue;

    tasks.push({
      ...draft,
      id: createId(),
      date: dateToLocalKey(date),
      recurrenceGroupId,
      createdAt: timestamp,
      updatedAt: timestamp,
      completed: false,
      reminderEnabled: draft.reminderEnabled,
    });
  }

  return tasks;
}

function applyDraft(task: ScheduleTask, draft: TaskDraft, date: string): ScheduleTask {
  return {
    ...task,
    ...draft,
    id: task.id,
    date,
    recurrenceGroupId: task.recurrenceGroupId,
    completed: task.completed,
    createdAt: task.createdAt,
    updatedAt: new Date().toISOString(),
  };
}

export function updateTaskCollection(
  tasks: ScheduleTask[],
  original: ScheduleTask,
  draft: TaskDraft,
  scope: RecurrenceScope,
): ScheduleTask[] {
  if (!original.recurrenceGroupId || scope === "only") {
    return [
      applyDraft(original, { ...draft, recurrenceType: "none", recurrenceWeekdays: undefined }, draft.date),
    ].map((task) => ({ ...task, recurrenceGroupId: undefined }));
  }

  const dateShift = differenceInCalendarDays(localKeyToDate(draft.date), localKeyToDate(original.date));

  return tasks
    .filter((task) => task.recurrenceGroupId === original.recurrenceGroupId)
    .filter((task) => scope === "all" || task.date >= original.date)
    .map((task) => applyDraft(task, draft, dateToLocalKey(addDays(localKeyToDate(task.date), dateShift))));
}

export function getTaskIdsForScope(
  tasks: ScheduleTask[],
  task: ScheduleTask,
  scope: RecurrenceScope,
): string[] {
  if (!task.recurrenceGroupId || scope === "only") return [task.id];

  return tasks
    .filter((item) => item.recurrenceGroupId === task.recurrenceGroupId)
    .filter((item) => scope === "all" || item.date >= task.date)
    .map((item) => item.id);
}
