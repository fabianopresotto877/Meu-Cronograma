"use client";

import { useMemo, useState } from "react";
import { addDays, addWeeks, format, startOfWeek, subWeeks } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Archive, CalendarClock, Check, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { useSchedule } from "@/hooks/useSchedule";
import { dateToLocalKey, getWeekDays, todayKey } from "@/lib/date";
import { getOverdueTasks } from "@/lib/scheduling/overdueTasks";
import { findFreeSlots } from "@/lib/scheduling/findFreeSlots";
import { WeeklySummary } from "@/components/planner/WeeklySummary";
import { FreeSlotSuggestions } from "@/components/planner/FreeSlotSuggestions";
import { EmptyState } from "@/components/ui/EmptyState";
import { useTaskModal } from "@/components/layout/AppShell";
import { LoadingState } from "@/components/ui/LoadingState";
import type { FreeSlot, ScheduleTask, TaskDraft } from "@/types";

function toDraft(task: ScheduleTask): TaskDraft {
  return {
    title: task.title, date: task.date, hasTime: task.hasTime, startTime: task.startTime, endTime: task.endTime,
    categoryId: task.categoryId, priority: task.priority, notes: task.notes, recurrenceType: task.recurrenceType,
    recurrenceWeekdays: task.recurrenceWeekdays, reminderEnabled: task.reminderEnabled, reminderMinutesBefore: task.reminderMinutesBefore,
  };
}

export function WeeklyPlanner() {
  const { tasks, settings, updateTask, toggleTask, deleteTask, loading } = useSchedule();
  const { openEditTask } = useTaskModal();
  const [week, setWeek] = useState(new Date());
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [slotTask, setSlotTask] = useState<ScheduleTask>();
  const [slots, setSlots] = useState<FreeSlot[]>([]);
  const [bulkDate, setBulkDate] = useState(todayKey());
  const weekDays = getWeekDays(week);
  const start = dateToLocalKey(startOfWeek(week, { weekStartsOn: 0 }));
  const end = dateToLocalKey(addDays(startOfWeek(week, { weekStartsOn: 0 }), 6));
  const weekTasks = tasks.filter((task) => task.date >= start && task.date <= end);
  const overdue = useMemo(() => getOverdueTasks(tasks), [tasks]);

  if (loading) return <LoadingState />;

  async function moveTasks(taskIds: string[], date: string): Promise<void> {
    if (taskIds.length > 1 && !window.confirm(`Reagendar ${taskIds.length} tarefas para ${date}?`)) return;
    await Promise.all(tasks.filter((task) => taskIds.includes(task.id)).map((task) => updateTask(task, { ...toDraft(task), date }, "only")));
    setSelectedIds([]);
  }

  async function applySlot(slot: FreeSlot): Promise<void> {
    if (!slotTask) return;
    await updateTask(slotTask, { ...toDraft(slotTask), date: slot.date, hasTime: true, startTime: slot.startTime, endTime: slot.endTime }, "only");
    setSlotTask(undefined); setSlots([]);
  }

  return (
    <div className="space-y-6">
      <WeeklySummary tasks={weekTasks} overdueCount={overdue.length} period={`${format(startOfWeek(week, { weekStartsOn: 0 }), "d MMM", { locale: ptBR })} — ${format(addDays(startOfWeek(week, { weekStartsOn: 0 }), 6), "d MMM yyyy", { locale: ptBR })}`} />
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Tarefas atrasadas</h2><span className="text-xs font-bold text-rose-600">{overdue.length}</span></div>
        {overdue.length === 0 ? <EmptyState title="Tudo em dia" description="Você não possui tarefas atrasadas." /> : (
          <>
            <div className="space-y-2">{overdue.map((task) => <OverdueRow key={task.id} task={task} selected={selectedIds.includes(task.id)} onSelect={() => setSelectedIds((current) => current.includes(task.id) ? current.filter((id) => id !== task.id) : [...current, task.id])} onFreeSlot={() => { setSlotTask(task); setSlots(findFreeSlots(tasks, settings, settings.defaultTaskDurationMinutes)); }} onEdit={() => openEditTask(task)} />)}</div>
            {selectedIds.length > 0 && <div className="mt-3 flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800"><button type="button" className="secondary-button" onClick={() => void moveTasks(selectedIds, todayKey())}>Mover para hoje</button><button type="button" className="secondary-button" onClick={() => void moveTasks(selectedIds, dateToLocalKey(addDays(new Date(), 1)))}>Mover para amanhã</button><span className="inline-flex items-center gap-1"><input aria-label="Nova data" className="form-input w-36" type="date" value={bulkDate} onChange={(event) => setBulkDate(event.target.value)} /><button type="button" className="secondary-button" onClick={() => void moveTasks(selectedIds, bulkDate)}>Aplicar data</button></span><button type="button" className="secondary-button" onClick={() => { if (window.confirm(`Concluir ${selectedIds.length} tarefas?`)) void Promise.all(tasks.filter((task) => selectedIds.includes(task.id) && !task.completed).map(toggleTask)).then(() => setSelectedIds([])); }}><Check size={15} className="inline" /> Concluir</button><button type="button" className="secondary-button" onClick={() => { if (window.confirm(`Arquivar ${selectedIds.length} tarefas?`)) void Promise.all(tasks.filter((task) => selectedIds.includes(task.id)).map((task) => deleteTask(task, "only"))).then(() => setSelectedIds([])); }}><Archive size={15} className="inline" /> Arquivar</button></div>}
          </>
        )}
      </section>
      {slotTask && <FreeSlotSuggestions slots={slots} onConfirm={(slot) => void applySlot(slot)} onClose={() => setSlotTask(undefined)} />}
      <section>
        <div className="mb-3 flex items-center justify-between"><button type="button" className="icon-button" aria-label="Semana anterior" onClick={() => setWeek(subWeeks(week, 1))}><ChevronLeft size={18} /></button><h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Agenda dos próximos sete dias</h2><button type="button" className="icon-button" aria-label="Próxima semana" onClick={() => setWeek(addWeeks(week, 1))}><ChevronRight size={18} /></button></div>
        <div className="grid gap-3 md:grid-cols-2">{weekDays.map((day) => { const key = dateToLocalKey(day); const dayTasks = tasks.filter((task) => task.date === key); return <div key={key} className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-extrabold capitalize text-teal-700 dark:text-teal-300">{format(day, "EEEE, d MMM", { locale: ptBR })}</p>{dayTasks.length === 0 ? <p className="mt-2 text-xs text-slate-400">Dia livre</p> : <div className="mt-2 space-y-1">{dayTasks.map((task) => <button type="button" key={task.id} onClick={() => openEditTask(task)} className="block w-full rounded-lg bg-slate-50 px-2 py-1.5 text-left text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{task.startTime ? `${task.startTime} · ` : ""}{task.title}</button>)}</div>}</div>; })}</div>
      </section>
    </div>
  );
}

function OverdueRow({ task, selected, onSelect, onFreeSlot, onEdit }: { task: ScheduleTask; selected: boolean; onSelect: () => void; onFreeSlot: () => void; onEdit: () => void }) {
  return <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-100 bg-white p-3 dark:border-rose-950 dark:bg-slate-900"><input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Selecionar ${task.title}`} className="accent-teal-700" /><div className="min-w-32 flex-1"><p className="text-sm font-bold text-slate-700 dark:text-slate-200">{task.title}</p><p className="text-xs text-rose-600">{task.date}</p></div><button type="button" className="task-action" onClick={onFreeSlot}><Clock3 size={14} /> Horário livre</button><button type="button" className="task-action" onClick={onEdit}><CalendarClock size={14} /> Editar</button></div>;
}
