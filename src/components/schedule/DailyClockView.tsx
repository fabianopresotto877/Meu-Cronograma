"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, Clock3, Plus } from "lucide-react";
import { TaskCard } from "@/components/tasks/TaskCard";
import { TaskList } from "@/components/tasks/TaskList";
import { useSchedule } from "@/hooks/useSchedule";
import { todayKey } from "@/lib/date";
import {
  assignTaskRings,
  DAY_MINUTES,
  describeArc,
  formatClockTime,
  formatDuration,
  getCategoryTimeSummary,
  getPlannedMinutes,
  getTaskDuration,
  minutesToAngle,
  minutesToTime,
  polarToCartesian,
} from "@/lib/scheduling/clock";
import type { Category, ScheduleTask } from "@/types";

const CENTER = 180;
const OUTER_RADIUS = 132;
const RING_GAP = 20;
const HOUR_MARKS = Array.from({ length: 24 }, (_, hour) => hour);

export function DailyClockView({
  date,
  tasks,
  categories,
  onEdit,
  onCreateAt,
}: {
  date: string;
  tasks: ScheduleTask[];
  categories: Category[];
  onEdit: (task: ScheduleTask) => void;
  onCreateAt: (startTime: string, endTime: string) => void;
}) {
  const { settings } = useSchedule();
  const [selectedTaskId, setSelectedTaskId] = useState<string>();
  const [now, setNow] = useState(() => new Date());
  const timedTasks = useMemo(() => tasks.filter((task) => task.hasTime && task.startTime && task.endTime), [tasks]);
  const untimedTasks = useMemo(() => tasks.filter((task) => !task.hasTime), [tasks]);
  const segments = useMemo(() => assignTaskRings(timedTasks), [timedTasks]);
  const summary = useMemo(() => getCategoryTimeSummary(timedTasks, categories), [categories, timedTasks]);
  const selectedTask = tasks.find((task) => task.id === selectedTaskId);
  const plannedMinutes = getPlannedMinutes(timedTasks);
  const freeMinutes = Math.max(0, DAY_MINUTES - plannedMinutes);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function createAtPointer(event: React.MouseEvent<SVGSVGElement>): void {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 360;
    const y = ((event.clientY - rect.top) / rect.height) * 360;
    const angle = (Math.atan2(y - CENTER, x - CENTER) * 180 / Math.PI + 450) % 360;
    const startMinutes = Math.round((angle / 360) * DAY_MINUTES / 15) * 15 % DAY_MINUTES;
    onCreateAt(minutesToTime(startMinutes), minutesToTime(startMinutes + settings.defaultTaskDurationMinutes));
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Visão circular do dia</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Toque em um espaço do relógio para adicionar uma atividade.</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 dark:bg-teal-950/50 dark:text-teal-200"><Clock3 size={13} /> 24 horas</span>
        </div>

        <svg viewBox="0 0 360 360" className="mx-auto block w-full max-w-md touch-manipulation" role="img" aria-label="Relógio da agenda diária" onClick={createAtPointer}>
          <circle cx={CENTER} cy={CENTER} r={OUTER_RADIUS} fill="none" stroke="currentColor" strokeWidth="20" className="text-slate-100 dark:text-slate-800" />
          {HOUR_MARKS.map((hour) => {
            const angle = minutesToAngle(hour * 60);
            const outer = polarToCartesian(CENTER, CENTER, 151, angle);
            const inner = polarToCartesian(CENTER, CENTER, hour % 3 === 0 ? 140 : 145, angle);
            return <line key={hour} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="currentColor" strokeWidth={hour % 3 === 0 ? 2 : 1} className="text-slate-300 dark:text-slate-600" />;
          })}
          {HOUR_MARKS.filter((hour) => hour % 3 === 0).map((hour) => {
            const point = polarToCartesian(CENTER, CENTER, 165, minutesToAngle(hour * 60));
            return <text key={hour} x={point.x} y={point.y} textAnchor="middle" dominantBaseline="middle" className="fill-slate-500 text-[10px] font-bold dark:fill-slate-400">{String(hour).padStart(2, "0")}</text>;
          })}
          {segments.map((segment, index) => {
            const category = categories.find((item) => item.id === segment.task.categoryId);
            const selected = segment.task.id === selectedTaskId;
            return (
              <path
                key={`${segment.task.id}-${index}`}
                d={describeArc(CENTER, CENTER, OUTER_RADIUS - segment.ring * RING_GAP, segment.start, segment.end)}
                fill="none"
                stroke={category?.color ?? "#94A3B8"}
                strokeWidth={selected ? 18 : 14}
                strokeLinecap="round"
                opacity={segment.task.completed ? 0.4 : 0.95}
                role="button"
                tabIndex={0}
                aria-label={`${segment.task.title}, ${segment.task.startTime} até ${segment.task.endTime}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedTaskId(segment.task.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") setSelectedTaskId(segment.task.id);
                }}
                className="cursor-pointer outline-none transition-[stroke-width,opacity] focus:opacity-70"
              />
            );
          })}
          {settings.showCurrentTimeIndicator && date === todayKey() ? <CurrentTimeIndicator now={now} /> : null}
          <circle cx={CENTER} cy={CENTER} r="36" className="fill-white dark:fill-slate-900" />
          <circle cx={CENTER} cy={CENTER} r="4" className="fill-teal-700 dark:fill-teal-300" />
          <text x={CENTER} y={CENTER - 10} textAnchor="middle" className="fill-slate-500 text-[11px] font-bold dark:fill-slate-400">Planejado</text>
          <text x={CENTER} y={CENTER + 12} textAnchor="middle" className="fill-slate-800 text-[22px] font-extrabold dark:fill-slate-100">{formatDuration(plannedMinutes)}</text>
        </svg>

        {timedTasks.length === 0 ? (
          <p className="mx-auto mt-1 max-w-sm text-center text-sm text-slate-500 dark:text-slate-400">Nenhuma atividade com horário. Toque no relógio para reservar um período.</p>
        ) : null}

        {settings.showCategorySummary ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {summary.map((item) => (
              <div key={item.categoryId ?? "uncategorized"} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="min-w-0 flex-1 truncate font-bold text-slate-700 dark:text-slate-200">{item.name}</span>
                <span className="text-slate-500 dark:text-slate-400">{formatDuration(item.minutes)}</span>
              </div>
            ))}
            {settings.showUnplannedTime ? (
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="min-w-0 flex-1 truncate font-bold text-slate-700 dark:text-slate-200">Tempo não planejado</span>
                <span className="text-slate-500 dark:text-slate-400">{formatDuration(freeMinutes)}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {selectedTask ? (
        <section>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-teal-700 dark:text-teal-300">Atividade selecionada</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {selectedTask.startTime && selectedTask.endTime ? `${formatClockTime(selectedTask.startTime, settings.timeFormat)} — ${formatClockTime(selectedTask.endTime, settings.timeFormat)} · ${formatDuration(getTaskDuration(selectedTask))}` : "Sem horário"}
              </p>
            </div>
            {selectedTask.reminderEnabled ? <Bell aria-label="Lembrete ativo" className="text-teal-600" size={16} /> : null}
          </div>
          <TaskCard task={selectedTask} onEdit={onEdit} />
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Tarefas sem horário</h3>
          <button type="button" onClick={() => onCreateAt("", "")} className="task-action text-teal-700 dark:text-teal-300"><Plus size={15} /> Adicionar</button>
        </div>
        <TaskList tasks={untimedTasks} onEdit={onEdit} emptyTitle="Nenhuma tarefa solta" emptyDescription="Use esta área para atividades sem horário definido." />
      </section>
    </div>
  );
}

function CurrentTimeIndicator({ now }: { now: Date }) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const outer = polarToCartesian(CENTER, CENTER, 142, minutesToAngle(minutes));
  return <line x1={CENTER} y1={CENTER} x2={outer.x} y2={outer.y} stroke="currentColor" strokeWidth="2" className="text-rose-500" />;
}
