import { addDays } from "date-fns";
import { dateToLocalKey } from "@/lib/date";
import type { AppSettings, FreeSlot, ScheduleTask } from "@/types";

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function toTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function findFreeSlots(tasks: ScheduleTask[], settings: AppSettings, durationMinutes: number): FreeSlot[] {
  const suggestions: FreeSlot[] = [];
  for (let offset = 0; offset < 7 && suggestions.length < 3; offset += 1) {
    const date = addDays(new Date(), offset);
    if (!settings.activeWeekdays.includes(date.getDay())) continue;
    const dateKey = dateToLocalKey(date);
    const busy = tasks
      .filter((task) => task.date === dateKey && task.hasTime && task.startTime && task.endTime && !task.completed && !task.deletedAt)
      .map((task) => ({ start: toMinutes(task.startTime!), end: toMinutes(task.endTime!) }))
      .sort((a, b) => a.start - b.start);
    let cursor = toMinutes(settings.dayStartTime);
    const dayEnd = toMinutes(settings.dayEndTime);
    for (const slot of busy) {
      if (cursor + durationMinutes <= slot.start - settings.minimumBreakMinutes) break;
      cursor = Math.max(cursor, slot.end + settings.minimumBreakMinutes);
    }
    if (cursor + durationMinutes <= dayEnd) {
      suggestions.push({ date: dateKey, startTime: toTime(cursor), endTime: toTime(cursor + durationMinutes) });
    }
  }
  return suggestions;
}
