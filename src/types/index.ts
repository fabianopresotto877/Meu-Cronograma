export type TaskPriority = "low" | "normal" | "high";

export type RecurrenceType = "none" | "daily" | "weekly" | "custom_weekdays";

export type RecurrenceScope = "only" | "future" | "all";

export interface ScheduleTask {
  id: string;
  title: string;
  date: string;
  hasTime: boolean;
  startTime?: string;
  endTime?: string;
  categoryId?: string;
  priority: TaskPriority;
  notes?: string;
  completed: boolean;
  completedAt?: string;
  recurrenceType: RecurrenceType;
  recurrenceWeekdays?: number[];
  recurrenceGroupId?: string;
  reminderEnabled: boolean;
  reminderMinutesBefore?: number;
  reminderSentAt?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
  order?: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  scheduleDefaultView: "list" | "clock";
  showCurrentTimeIndicator: boolean;
  showCategorySummary: boolean;
  showUnplannedTime: boolean;
  timeFormat: "24h" | "12h";
  defaultReminderMinutes: number;
  dayStartTime: string;
  dayEndTime: string;
  defaultTaskDurationMinutes: number;
  minimumBreakMinutes: number;
  activeWeekdays: number[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  timezone: string;
}

export type SyncStatus = "local" | "synced" | "syncing" | "offline" | "error";

export interface SyncQueueItem {
  id: string;
  entityType: "task" | "category" | "settings";
  entityId: string;
  operation: "create" | "update" | "delete";
  payload: unknown;
  createdAt: string;
  retryCount: number;
  lastError?: string;
}

export interface SyncConflict {
  id: string;
  entityType: SyncQueueItem["entityType"];
  entityId: string;
  localPayload: unknown;
  remotePayload: unknown;
  createdAt: string;
}

export interface BackupData {
  version: 2;
  exportedAt: string;
  tasks: ScheduleTask[];
  categories: Category[];
  settings: AppSettings;
}

export interface FreeSlot {
  date: string;
  startTime: string;
  endTime: string;
}

export interface TaskFilters {
  search: string;
  categoryId: string;
  status: "all" | "pending" | "completed";
  priority: "all" | TaskPriority;
  period: "today" | "7days" | "30days" | "all";
}

export type TaskDraft = Omit<ScheduleTask, "id" | "createdAt" | "updatedAt" | "completed" | "completedAt" | "deletedAt" | "reminderSentAt">;
