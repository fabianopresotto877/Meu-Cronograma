import { DEFAULT_SETTINGS } from "@/constants/settings";
import type { AppSettings, Category, ScheduleTask } from "@/types";

export interface RemoteTask {
  id: string;
  title: string;
  task_date: string;
  has_time: boolean;
  start_time: string | null;
  end_time: string | null;
  category_id: string | null;
  priority: ScheduleTask["priority"];
  notes: string | null;
  completed: boolean;
  completed_at: string | null;
  recurrence_type: ScheduleTask["recurrenceType"];
  recurrence_weekdays: number[] | null;
  recurrence_group_id: string | null;
  reminder_enabled: boolean;
  reminder_minutes_before: number | null;
  reminder_sent_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface RemoteCategory {
  id: string;
  name: string;
  color: string;
  icon: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export function taskToRemote(task: ScheduleTask, userId: string) {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    task_date: task.date,
    has_time: task.hasTime,
    start_time: task.startTime ?? null,
    end_time: task.endTime ?? null,
    category_id: task.categoryId ?? null,
    priority: task.priority,
    notes: task.notes ?? null,
    completed: task.completed,
    completed_at: task.completedAt ?? null,
    recurrence_type: task.recurrenceType,
    recurrence_weekdays: task.recurrenceWeekdays ?? null,
    recurrence_group_id: task.recurrenceGroupId ?? null,
    reminder_enabled: task.reminderEnabled,
    reminder_minutes_before: task.reminderMinutesBefore ?? null,
    reminder_sent_at: task.reminderSentAt ?? null,
    created_at: task.createdAt,
    updated_at: task.updatedAt,
    deleted_at: task.deletedAt ?? null,
  };
}

export function taskFromRemote(task: RemoteTask): ScheduleTask {
  return {
    id: task.id,
    title: task.title,
    date: task.task_date,
    hasTime: task.has_time,
    startTime: task.start_time ?? undefined,
    endTime: task.end_time ?? undefined,
    categoryId: task.category_id ?? undefined,
    priority: task.priority,
    notes: task.notes ?? undefined,
    completed: task.completed,
    completedAt: task.completed_at ?? undefined,
    recurrenceType: task.recurrence_type,
    recurrenceWeekdays: task.recurrence_weekdays ?? undefined,
    recurrenceGroupId: task.recurrence_group_id ?? undefined,
    reminderEnabled: task.reminder_enabled,
    reminderMinutesBefore: task.reminder_minutes_before ?? undefined,
    reminderSentAt: task.reminder_sent_at ?? undefined,
    createdAt: task.created_at,
    updatedAt: task.updated_at,
    deletedAt: task.deleted_at ?? undefined,
  };
}

export function categoryToRemote(category: Category, userId: string) {
  return {
    id: category.id,
    user_id: userId,
    name: category.name,
    color: category.color,
    icon: category.icon ?? null,
    display_order: category.order ?? 0,
    created_at: category.createdAt,
    updated_at: category.updatedAt,
    deleted_at: category.deletedAt ?? null,
  };
}

export function categoryFromRemote(category: RemoteCategory): Category {
  return {
    id: category.id,
    name: category.name,
    color: category.color,
    icon: category.icon ?? undefined,
    order: category.display_order,
    createdAt: category.created_at,
    updatedAt: category.updated_at,
    deletedAt: category.deleted_at ?? undefined,
  };
}

export function settingsToRemote(settings: AppSettings, userId: string) {
  return {
    user_id: userId,
    app_settings: settings,
    updated_at: new Date().toISOString(),
  };
}

export function settingsFromRemote(value: unknown): AppSettings {
  if (!value || typeof value !== "object") return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...(value as Partial<AppSettings>) };
}
