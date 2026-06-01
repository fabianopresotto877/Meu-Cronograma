import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ptBR } from "date-fns/locale";

export const DATE_FORMAT = "yyyy-MM-dd";

export function dateToLocalKey(date: Date): string {
  return format(date, DATE_FORMAT);
}

export function localKeyToDate(date: string): Date {
  return parseISO(`${date}T00:00:00`);
}

export function todayKey(): string {
  return dateToLocalKey(new Date());
}

export function formatLongDate(date: string): string {
  return format(localKeyToDate(date), "d 'de' MMMM 'de' yyyy", { locale: ptBR });
}

export function formatWeekday(date: string): string {
  return format(localKeyToDate(date), "EEEE", { locale: ptBR });
}

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getMonthGrid(date: Date): Date[] {
  const start = startOfWeek(startOfMonth(date), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(date), { weekStartsOn: 0 });
  const days: Date[] = [];

  for (let current = start; current <= end; current = addDays(current, 1)) {
    days.push(current);
  }

  return days;
}

export function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

export function compareTasksByTime(
  first: { hasTime: boolean; startTime?: string; date: string },
  second: { hasTime: boolean; startTime?: string; date: string },
): number {
  const dateComparison = first.date.localeCompare(second.date);
  if (dateComparison !== 0) return dateComparison;
  if (first.hasTime !== second.hasTime) return first.hasTime ? -1 : 1;
  return (first.startTime ?? "").localeCompare(second.startTime ?? "");
}
