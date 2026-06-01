"use client";

import { addMonths, format, isSameMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateToLocalKey, getMonthGrid, isToday } from "@/lib/date";
import type { ScheduleTask } from "@/types";

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

interface MonthCalendarProps {
  visibleMonth: Date;
  selectedDate: string;
  tasks: ScheduleTask[];
  onVisibleMonthChange: (date: Date) => void;
  onSelectDate: (date: string) => void;
}

export function MonthCalendar({
  visibleMonth,
  selectedDate,
  tasks,
  onVisibleMonthChange,
  onSelectDate,
}: MonthCalendarProps) {
  const daysWithTasks = new Set(tasks.map((task) => task.date));

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-5 flex items-center justify-between gap-2">
        <button type="button" aria-label="Mês anterior" className="icon-button" onClick={() => onVisibleMonthChange(subMonths(visibleMonth, 1))}><ChevronLeft size={20} /></button>
        <h2 className="text-base font-extrabold capitalize text-slate-800 dark:text-slate-100">{format(visibleMonth, "MMMM 'de' yyyy", { locale: ptBR })}</h2>
        <button type="button" aria-label="Próximo mês" className="icon-button" onClick={() => onVisibleMonthChange(addMonths(visibleMonth, 1))}><ChevronRight size={20} /></button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((weekday, index) => <span key={`${weekday}-${index}`} className="py-1 text-center text-[11px] font-bold text-slate-400">{weekday}</span>)}
        {getMonthGrid(visibleMonth).map((day) => {
          const key = dateToLocalKey(day);
          const selected = key === selectedDate;
          const currentDay = isToday(day);
          return (
            <button
              key={key}
              type="button"
              aria-label={format(day, "dd/MM/yyyy")}
              aria-pressed={selected}
              onClick={() => onSelectDate(key)}
              className={`relative grid aspect-square min-h-10 place-items-center rounded-xl text-sm font-semibold transition-colors ${
                selected
                  ? "bg-teal-700 text-white"
                  : currentDay
                    ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-200"
                    : isSameMonth(day, visibleMonth)
                      ? "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      : "text-slate-300 dark:text-slate-600"
              }`}
            >
              {format(day, "d")}
              {daysWithTasks.has(key) && <span className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? "bg-white" : "bg-teal-600"}`} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
