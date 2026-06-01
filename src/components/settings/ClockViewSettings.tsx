"use client";

import { Clock3 } from "lucide-react";
import { useSchedule } from "@/hooks/useSchedule";

export function ClockViewSettings() {
  const { settings, saveSettings } = useSchedule();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex items-start gap-3">
        <Clock3 className="mt-0.5 shrink-0 text-teal-700 dark:text-teal-300" size={20} />
        <div className="flex-1">
          <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Modo relógio</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Ajuste a visualização circular da agenda diária.</p>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        <label className="form-label">
          Visualização inicial
          <select className="form-input" value={settings.scheduleDefaultView} onChange={(event) => void saveSettings({ ...settings, scheduleDefaultView: event.target.value as "list" | "clock" })}>
            <option value="clock">Relógio</option>
            <option value="list">Lista</option>
          </select>
        </label>
        <label className="form-label">
          Formato dos horários
          <select className="form-input" value={settings.timeFormat} onChange={(event) => void saveSettings({ ...settings, timeFormat: event.target.value as "24h" | "12h" })}>
            <option value="24h">24 horas</option>
            <option value="12h">12 horas (AM/PM)</option>
          </select>
        </label>
        <SettingCheckbox checked={settings.showCurrentTimeIndicator} onChange={(showCurrentTimeIndicator) => void saveSettings({ ...settings, showCurrentTimeIndicator })}>Mostrar indicador do horário atual</SettingCheckbox>
        <SettingCheckbox checked={settings.showCategorySummary} onChange={(showCategorySummary) => void saveSettings({ ...settings, showCategorySummary })}>Mostrar resumo por categoria</SettingCheckbox>
        <SettingCheckbox checked={settings.showUnplannedTime} onChange={(showUnplannedTime) => void saveSettings({ ...settings, showUnplannedTime })}>Mostrar tempo não planejado</SettingCheckbox>
      </div>
    </section>
  );
}

function SettingCheckbox({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-h-10 items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
      <input className="h-5 w-5 accent-teal-700" type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {children}
    </label>
  );
}
