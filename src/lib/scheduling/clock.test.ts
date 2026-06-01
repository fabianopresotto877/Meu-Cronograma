import { describe, expect, it } from "vitest";
import {
  assignTaskRings,
  describeArc,
  getCategoryTimeSummary,
  getPlannedMinutes,
  getTaskDuration,
  getTimeRangeSegments,
  minutesToAngle,
} from "@/lib/scheduling/clock";
import type { Category, ScheduleTask } from "@/types";

const timestamp = "2026-06-01T12:00:00.000Z";

function createTask(id: string, startTime: string, endTime: string, categoryId?: string): ScheduleTask {
  return {
    id,
    title: `Tarefa ${id}`,
    date: "2026-06-01",
    hasTime: true,
    startTime,
    endTime,
    categoryId,
    priority: "normal",
    completed: false,
    recurrenceType: "none",
    reminderEnabled: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

const categories: Category[] = [{
  id: "work",
  name: "Trabalho",
  color: "#8294B8",
  createdAt: timestamp,
  updatedAt: timestamp,
}];

describe("clock schedule utilities", () => {
  it("maps minutes to SVG angles around the full day", () => {
    expect(minutesToAngle(0)).toBe(-90);
    expect(minutesToAngle(360)).toBe(0);
    expect(minutesToAngle(720)).toBe(90);
    expect(minutesToAngle(1080)).toBe(180);
    expect(minutesToAngle(1440)).toBe(270);
  });

  it("creates a valid SVG arc", () => {
    expect(describeArc(180, 180, 120, 0, 360)).toBe("M 180 60 A 120 120 0 0 1 300 180");
  });

  it("splits overnight ranges and treats equal times as a full day", () => {
    expect(getTimeRangeSegments("22:00", "02:00")).toEqual([
      { start: 1320, end: 1440 },
      { start: 0, end: 120 },
    ]);
    expect(getTaskDuration(createTask("overnight", "22:00", "02:00"))).toBe(240);
    expect(getTaskDuration(createTask("full-day", "08:00", "08:00"))).toBe(1440);
  });

  it("assigns overlapping activities to concentric rings", () => {
    const segments = assignTaskRings([
      createTask("first", "09:00", "11:00"),
      createTask("overlap", "10:00", "12:00"),
      createTask("later", "14:00", "15:00"),
    ]);
    expect(segments.find((segment) => segment.task.id === "first")?.ring).toBe(0);
    expect(segments.find((segment) => segment.task.id === "overlap")?.ring).toBe(1);
    expect(segments.find((segment) => segment.task.id === "later")?.ring).toBe(0);
  });

  it("counts planned time without double counting overlaps", () => {
    expect(getPlannedMinutes([
      createTask("first", "09:00", "11:00"),
      createTask("overlap", "10:00", "12:00"),
      createTask("night", "23:00", "01:00"),
    ])).toBe(300);
  });

  it("groups duration by category", () => {
    expect(getCategoryTimeSummary([
      createTask("first", "09:00", "10:30", "work"),
      createTask("second", "11:00", "12:00"),
    ], categories)).toEqual([
      { categoryId: "work", name: "Trabalho", color: "#8294B8", minutes: 90 },
      { categoryId: undefined, name: "Sem categoria", color: "#94A3B8", minutes: 60 },
    ]);
  });
});
