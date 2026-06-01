"use client";

import { useSchedule } from "@/hooks/useSchedule";

const WEEKDAYS = [{ value: 0, label: "D" }, { value: 1, label: "S" }, { value: 2, label: "T" }, { value: 3, label: "Q" }, { value: 4, label: "Q" }, { value: 5, label: "S" }, { value: 6, label: "S" }];

export function PlanningSettings() {
  const { settings, saveSettings } = useSchedule();
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Planejamento semanal</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="form-label">Início do dia<input className="form-input" type="time" value={settings.dayStartTime} onChange={(event) => void saveSettings({ ...settings, dayStartTime: event.target.value })} /></label>
        <label className="form-label">Fim do dia<input className="form-input" type="time" value={settings.dayEndTime} onChange={(event) => void saveSettings({ ...settings, dayEndTime: event.target.value })} /></label>
        <label className="form-label">Duração padrão<input className="form-input" min={5} type="number" value={settings.defaultTaskDurationMinutes} onChange={(event) => void saveSettings({ ...settings, defaultTaskDurationMinutes: Number(event.target.value) })} /></label>
        <label className="form-label">Intervalo mínimo<input className="form-input" min={0} type="number" value={settings.minimumBreakMinutes} onChange={(event) => void saveSettings({ ...settings, minimumBreakMinutes: Number(event.target.value) })} /></label>
      </div>
      <p className="mt-4 text-xs font-bold text-slate-600 dark:text-slate-300">Dias ativos</p>
      <div className="mt-2 flex gap-2">
        {WEEKDAYS.map((day) => <button key={day.value} type="button" aria-pressed={settings.activeWeekdays.includes(day.value)} onClick={() => void saveSettings({ ...settings, activeWeekdays: settings.activeWeekdays.includes(day.value) ? settings.activeWeekdays.filter((value) => value !== day.value) : [...settings.activeWeekdays, day.value] })} className={`grid h-9 w-9 place-items-center rounded-full text-xs font-bold ${settings.activeWeekdays.includes(day.value) ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-500 dark:bg-slate-800"}`}>{day.label}</button>)}
      </div>
    </section>
  );
}
