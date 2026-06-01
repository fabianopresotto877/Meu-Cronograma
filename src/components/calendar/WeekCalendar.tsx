"use client";

import { addWeeks, format, subWeeks } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateToLocalKey, getWeekDays, isToday } from "@/lib/date";
import type { ScheduleTask } from "@/types";

interface WeekCalendarProps {
  visibleWeek: Date;
  selectedDate: string;
  tasks: ScheduleTask[];
  onVisibleWeekChange: (date: Date) => void;
  onSelectDate: (date: string) => void;
}

export function WeekCalendar({
  visibleWeek,
  selectedDate,
  tasks,
  onVisibleWeekChange,
  onSelectDate,
}: WeekCalendarProps) {
  const daysWithTasks = new Set(tasks.map((task) => task.date));

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-5 flex items-center justify-between gap-2">
        <button type="button" aria-label="Semana anterior" className="icon-button" onClick={() => onVisibleWeekChange(subWeeks(visibleWeek, 1))}><ChevronLeft size={20} /></button>
        <h2 className="text-sm font-extrabold capitalize text-slate-800 dark:text-slate-100">{format(visibleWeek, "MMMM 'de' yyyy", { locale: ptBR })}</h2>
        <button type="button" aria-label="Próxima semana" className="icon-button" onClick={() => onVisibleWeekChange(addWeeks(visibleWeek, 1))}><ChevronRight size={20} /></button>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {getWeekDays(visibleWeek).map((day) => {
          const key = dateToLocalKey(day);
          const selected = key === selectedDate;
          return (
            <button
              key={key}
              type="button"
              aria-label={format(day, "dd/MM/yyyy")}
              aria-pressed={selected}
              onClick={() => onSelectDate(key)}
              className={`relative flex min-h-20 flex-col items-center justify-center rounded-2xl text-sm transition-colors ${
                selected
                  ? "bg-teal-700 text-white"
                  : isToday(day)
                    ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-200"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <span className="text-[10px] font-bold uppercase">{format(day, "EEE", { locale: ptBR }).slice(0, 3)}</span>
              <span className="mt-1 text-lg font-extrabold">{format(day, "d")}</span>
              {daysWithTasks.has(key) && <span className={`absolute bottom-2 h-1 w-1 rounded-full ${selected ? "bg-white" : "bg-teal-600"}`} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
