"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addDays } from "date-fns";
import { CalendarClock, CheckCircle2, ChevronLeft, ChevronRight, Plus, RotateCcw } from "lucide-react";
import { useTaskModal } from "@/components/layout/AppShell";
import { DailyClockView } from "@/components/schedule/DailyClockView";
import { ScheduleViewToggle } from "@/components/schedule/ScheduleViewToggle";
import { TaskList } from "@/components/tasks/TaskList";
import { LoadingState } from "@/components/ui/LoadingState";
import { useSchedule } from "@/hooks/useSchedule";
import { capitalize, dateToLocalKey, formatLongDate, formatWeekday, localKeyToDate, todayKey } from "@/lib/date";
import { getOverdueTasks } from "@/lib/scheduling/overdueTasks";

export default function TodayPage() {
  const { tasks, loading, categories, settings, saveSettings } = useSchedule();
  const [highlightedTaskId, setHighlightedTaskId] = useState<string>();
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [hideOverdue, setHideOverdue] = useState(false);
  const { openCreateTask, openEditTask } = useTaskModal();
  const today = todayKey();
  const selectedTasks = tasks.filter((task) => task.date === selectedDate);
  const timedTasks = selectedTasks.filter((task) => task.hasTime);
  const untimedTasks = selectedTasks.filter((task) => !task.hasTime);
  const allCompleted = selectedTasks.length > 0 && selectedTasks.every((task) => task.completed);
  const overdueTasks = getOverdueTasks(tasks);

  useEffect(() => {
    queueMicrotask(() => setHighlightedTaskId(new URLSearchParams(window.location.search).get("task") ?? undefined));
  }, []);

  function moveDay(amount: number): void {
    setSelectedDate(dateToLocalKey(addDays(localKeyToDate(selectedDate), amount)));
  }

  if (loading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">Olá</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{capitalize(formatWeekday(selectedDate))}</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{formatLongDate(selectedDate)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-label="Dia anterior" onClick={() => moveDay(-1)} className="icon-button border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"><ChevronLeft size={17} /></button>
            <button type="button" aria-label="Próximo dia" onClick={() => moveDay(1)} className="icon-button border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"><ChevronRight size={17} /></button>
            <button type="button" onClick={() => setSelectedDate(today)} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-bold text-teal-700 shadow-sm dark:bg-slate-900 dark:text-teal-300">
              {selectedDate === today ? <CalendarClock size={15} /> : <RotateCcw size={15} />} Hoje
            </button>
          </div>
        </div>
        <div className="mt-4">
          <ScheduleViewToggle value={settings.scheduleDefaultView} onChange={(scheduleDefaultView) => void saveSettings({ ...settings, scheduleDefaultView })} />
        </div>
      </header>

      {allCompleted ? (
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-teal-50 p-4 text-sm font-semibold text-teal-800 dark:bg-teal-950/50 dark:text-teal-200">
          <CheckCircle2 size={20} />
          Cronograma concluído. Bom trabalho!
        </div>
      ) : null}
      {selectedDate === today && !hideOverdue && overdueTasks.length > 0 ? (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          <p className="font-bold">Você possui {overdueTasks.length} {overdueTasks.length === 1 ? "tarefa atrasada" : "tarefas atrasadas"}.</p>
          <div className="mt-3 flex gap-3"><Link href="/planner" className="font-bold text-teal-700 dark:text-teal-300">Revisar agora</Link><button type="button" className="font-bold text-slate-500" onClick={() => setHideOverdue(true)}>Ocultar por enquanto</button></div>
        </div>
      ) : null}

      {settings.scheduleDefaultView === "clock" ? (
        <DailyClockView
          date={selectedDate}
          tasks={selectedTasks}
          categories={categories}
          onEdit={openEditTask}
          onCreateAt={(startTime, endTime) => openCreateTask(selectedDate, startTime && endTime ? { startTime, endTime } : undefined)}
        />
      ) : (
        <>
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Agenda do dia</h2>
              <span className="text-xs font-semibold text-slate-400">{timedTasks.length} com horário</span>
            </div>
            <TaskList tasks={timedTasks} onEdit={openEditTask} emptyTitle="Nenhum compromisso com horário" emptyDescription="Seu dia ainda está livre. Adicione blocos de horário quando precisar." highlightedTaskId={highlightedTaskId} />
          </section>

          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Tarefas sem horário</h2>
              <button type="button" onClick={() => openCreateTask(selectedDate)} className="task-action text-teal-700 dark:text-teal-300"><Plus size={15} /> Adicionar</button>
            </div>
            <TaskList tasks={untimedTasks} onEdit={openEditTask} emptyTitle="Nenhuma tarefa solta" emptyDescription="Use esta área para tarefas do dia que não precisam de horário definido." highlightedTaskId={highlightedTaskId} />
          </section>
        </>
      )}
    </div>
  );
}
