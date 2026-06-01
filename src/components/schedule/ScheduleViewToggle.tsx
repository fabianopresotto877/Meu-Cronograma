"use client";

import { Clock3, List } from "lucide-react";

export function ScheduleViewToggle({
  value,
  onChange,
}: {
  value: "list" | "clock";
  onChange: (value: "list" | "clock") => void;
}) {
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800" aria-label="Visualização da agenda">
      <button type="button" aria-pressed={value === "clock"} onClick={() => onChange("clock")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${value === "clock" ? "bg-white text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-200" : "text-slate-500"}`}>
        <Clock3 size={14} /> Relógio
      </button>
      <button type="button" aria-pressed={value === "list"} onClick={() => onChange("list")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${value === "list" ? "bg-white text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-200" : "text-slate-500"}`}>
        <List size={14} /> Lista
      </button>
    </div>
  );
}
