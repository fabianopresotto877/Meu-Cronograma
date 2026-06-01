import type { Category, ScheduleTask } from "@/types";

export const DAY_MINUTES = 24 * 60;

export interface TimeSegment {
  start: number;
  end: number;
}

export interface ClockTaskSegment extends TimeSegment {
  task: ScheduleTask;
  ring: number;
}

export interface CategoryTimeSummary {
  categoryId?: string;
  name: string;
  color: string;
  minutes: number;
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
  const normalized = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

export function formatClockTime(time: string, format: "24h" | "12h"): string {
  if (format === "24h") return time;
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return `${remainder} min`;
  if (remainder === 0) return `${hours}h`;
  return `${hours}h ${remainder}min`;
}

export function getTimeRangeSegments(startTime: string, endTime: string): TimeSegment[] {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (start === end) return [{ start: 0, end: DAY_MINUTES }];
  if (end > start) return [{ start, end }];
  return [{ start, end: DAY_MINUTES }, { start: 0, end }];
}

export function getTaskDuration(task: Pick<ScheduleTask, "hasTime" | "startTime" | "endTime">): number {
  if (!task.hasTime || !task.startTime || !task.endTime) return 0;
  return getTimeRangeSegments(task.startTime, task.endTime).reduce((total, segment) => total + segment.end - segment.start, 0);
}

export function minutesToAngle(minutes: number): number {
  return (minutes / DAY_MINUTES) * 360 - 90;
}

export function polarToCartesian(centerX: number, centerY: number, radius: number, angle: number): { x: number; y: number } {
  const radians = (angle * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY + radius * Math.sin(radians),
  };
}

export function describeArc(centerX: number, centerY: number, radius: number, start: number, end: number): string {
  const startPoint = polarToCartesian(centerX, centerY, radius, minutesToAngle(start));
  const endPoint = polarToCartesian(centerX, centerY, radius, minutesToAngle(end));
  const largeArc = end - start > DAY_MINUTES / 2 ? 1 : 0;
  return `M ${round(startPoint.x)} ${round(startPoint.y)} A ${radius} ${radius} 0 ${largeArc} 1 ${round(endPoint.x)} ${round(endPoint.y)}`;
}

export function splitFullDaySegment(segment: TimeSegment): TimeSegment[] {
  if (segment.end - segment.start < DAY_MINUTES) return [segment];
  return [{ start: 0, end: DAY_MINUTES / 2 }, { start: DAY_MINUTES / 2, end: DAY_MINUTES }];
}

export function segmentsOverlap(left: TimeSegment, right: TimeSegment): boolean {
  return left.start < right.end && left.end > right.start;
}

export function assignTaskRings(tasks: ScheduleTask[]): ClockTaskSegment[] {
  const timedTasks = tasks
    .filter((task) => task.hasTime && task.startTime && task.endTime)
    .toSorted((left, right) => timeToMinutes(left.startTime!) - timeToMinutes(right.startTime!));
  const rings: ScheduleTask[][] = [];
  const ringByTask = new Map<string, number>();

  for (const task of timedTasks) {
    const taskSegments = getTimeRangeSegments(task.startTime!, task.endTime!);
    const availableRing = rings.findIndex((ringTasks) => ringTasks.every((ringTask) => (
      getTimeRangeSegments(ringTask.startTime!, ringTask.endTime!).every((ringSegment) => (
        taskSegments.every((taskSegment) => !segmentsOverlap(ringSegment, taskSegment))
      ))
    )));
    const ring = availableRing === -1 ? rings.length : availableRing;
    if (!rings[ring]) rings[ring] = [];
    rings[ring].push(task);
    ringByTask.set(task.id, ring);
  }

  return timedTasks.flatMap((task) => (
    getTimeRangeSegments(task.startTime!, task.endTime!).flatMap(splitFullDaySegment).map((segment) => ({
      ...segment,
      task,
      ring: ringByTask.get(task.id) ?? 0,
    }))
  ));
}

export function getPlannedMinutes(tasks: ScheduleTask[]): number {
  const segments = tasks
    .filter((task) => task.hasTime && task.startTime && task.endTime)
    .flatMap((task) => getTimeRangeSegments(task.startTime!, task.endTime!))
    .toSorted((left, right) => left.start - right.start);
  let total = 0;
  let current: TimeSegment | undefined;

  for (const segment of segments) {
    if (!current) {
      current = { ...segment };
      continue;
    }
    if (segment.start <= current.end) {
      current.end = Math.max(current.end, segment.end);
      continue;
    }
    total += current.end - current.start;
    current = { ...segment };
  }
  return total + (current ? current.end - current.start : 0);
}

export function getCategoryTimeSummary(tasks: ScheduleTask[], categories: Category[]): CategoryTimeSummary[] {
  const summary = new Map<string, CategoryTimeSummary>();
  for (const task of tasks) {
    const minutes = getTaskDuration(task);
    if (minutes === 0) continue;
    const category = categories.find((item) => item.id === task.categoryId);
    const key = category?.id ?? "uncategorized";
    const current = summary.get(key) ?? {
      categoryId: category?.id,
      name: category?.name ?? "Sem categoria",
      color: category?.color ?? "#94A3B8",
      minutes: 0,
    };
    current.minutes += minutes;
    summary.set(key, current);
  }
  return [...summary.values()].toSorted((left, right) => right.minutes - left.minutes);
}

function round(value: number): number {
  return Number(value.toFixed(2));
}
