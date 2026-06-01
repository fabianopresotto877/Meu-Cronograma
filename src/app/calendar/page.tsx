"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarPlus, RotateCcw } from "lucide-react";
import { useTaskModal } from "@/components/layout/AppShell";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { WeekCalendar } from "@/components/calendar/WeekCalendar";
import { DailyClockView } from "@/components/schedule/DailyClockView";
import { ScheduleViewToggle } from "@/components/schedule/ScheduleViewToggle";
import { TaskList } from "@/components/tasks/TaskList";
import { LoadingState } from "@/components/ui/LoadingState";
import { useSchedule } from "@/hooks/useSchedule";
import { capitalize, formatLongDate, formatWeekday, localKeyToDate, todayKey } from "@/lib/date";

export default function CalendarPage() {
  const { tasks, categories, settings, saveSettings, loading } = useSchedule();
  const { openCreateTask, openEditTask } = useTaskModal();
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [visibleDate, setVisibleDate] = useState(new Date());
  const [mode, setMode] = useState<"month" | "week">("month");
  const selectedTasks = tasks.filter((task) => task.date === selectedDate);

  function returnToToday(): void {
    const today = new Date();
    setSelectedDate(todayKey());
    setVisibleDate(today);
  }

  if (loading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">Planeje sua rotina</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Calendário</h1>
        </div>
        <button type="button" onClick={returnToToday} className="secondary-button inline-flex items-center gap-2"><RotateCcw size={15} /> Hoje</button>
      </header>

      <div className="mb-4 inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button type="button" onClick={() => setMode("month")} className={`rounded-lg px-4 py-2 text-xs font-bold ${mode === "month" ? "bg-white text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-200" : "text-slate-500"}`}>Mês</button>
        <button type="button" onClick={() => setMode("week")} className={`rounded-lg px-4 py-2 text-xs font-bold ${mode === "week" ? "bg-white text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-200" : "text-slate-500"}`}>Semana</button>
      </div>
      <Link href="/planner" className="secondary-button mb-4 ml-2 inline-flex items-center gap-2">Planejar semana</Link>

      {mode === "month" ? (
        <MonthCalendar visibleMonth={visibleDate} selectedDate={selectedDate} tasks={tasks} onVisibleMonthChange={setVisibleDate} onSelectDate={(date) => { setSelectedDate(date); setVisibleDate(localKeyToDate(date)); }} />
      ) : (
        <WeekCalendar visibleWeek={visibleDate} selectedDate={selectedDate} tasks={tasks} onVisibleWeekChange={setVisibleDate} onSelectDate={(date) => { setSelectedDate(date); setVisibleDate(localKeyToDate(date)); }} />
      )}

      <section className="mt-7">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-teal-700 dark:text-teal-300">{capitalize(formatWeekday(selectedDate))}</p>
            <h2 className="mt-1 text-lg font-extrabold text-slate-800 dark:text-slate-100">{formatLongDate(selectedDate)}</h2>
          </div>
          <button type="button" onClick={() => openCreateTask(selectedDate)} className="primary-button inline-flex items-center gap-2"><CalendarPlus size={17} /> Adicionar</button>
        </div>
        <div className="mb-4">
          <ScheduleViewToggle value={settings.scheduleDefaultView} onChange={(scheduleDefaultView) => void saveSettings({ ...settings, scheduleDefaultView })} />
        </div>
        {settings.scheduleDefaultView === "clock" ? (
          <DailyClockView
            date={selectedDate}
            tasks={selectedTasks}
            categories={categories}
            onEdit={openEditTask}
            onCreateAt={(startTime, endTime) => openCreateTask(selectedDate, startTime && endTime ? { startTime, endTime } : undefined)}
          />
        ) : (
          <TaskList tasks={selectedTasks} onEdit={openEditTask} emptyTitle="Dia livre" emptyDescription="Não há atividades para esta data. Você pode adicionar uma diretamente pelo calendário." />
        )}
      </section>
    </div>
  );
}
