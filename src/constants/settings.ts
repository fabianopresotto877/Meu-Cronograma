import type { AppSettings } from "@/types";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  scheduleDefaultView: "clock",
  showCurrentTimeIndicator: true,
  showCategorySummary: true,
  showUnplannedTime: true,
  timeFormat: "24h",
  defaultReminderMinutes: 15,
  dayStartTime: "08:00",
  dayEndTime: "22:00",
  defaultTaskDurationMinutes: 60,
  minimumBreakMinutes: 0,
  activeWeekdays: [0, 1, 2, 3, 4, 5, 6],
};
