import { addDays } from "date-fns";
import { dateToLocalKey } from "@/lib/date";
import { getTimeRangeSegments, minutesToTime, timeToMinutes } from "@/lib/scheduling/clock";
import type { AppSettings, FreeSlot, ScheduleTask } from "@/types";

export function findFreeSlots(tasks: ScheduleTask[], settings: AppSettings, durationMinutes: number): FreeSlot[] {
  const suggestions: FreeSlot[] = [];
  for (let offset = 0; offset < 7 && suggestions.length < 3; offset += 1) {
    const date = addDays(new Date(), offset);
    if (!settings.activeWeekdays.includes(date.getDay())) continue;
    const dateKey = dateToLocalKey(date);
    const busy = tasks
      .filter((task) => task.date === dateKey && task.hasTime && task.startTime && task.endTime && !task.completed && !task.deletedAt)
      .flatMap((task) => getTimeRangeSegments(task.startTime!, task.endTime!))
      .sort((a, b) => a.start - b.start);
    let cursor = timeToMinutes(settings.dayStartTime);
    const dayEnd = timeToMinutes(settings.dayEndTime);
    for (const slot of busy) {
      if (cursor + durationMinutes <= slot.start - settings.minimumBreakMinutes) break;
      cursor = Math.max(cursor, slot.end + settings.minimumBreakMinutes);
    }
    if (cursor + durationMinutes <= dayEnd) {
      suggestions.push({ date: dateKey, startTime: minutesToTime(cursor), endTime: minutesToTime(cursor + durationMinutes) });
    }
  }
  return suggestions;
}
