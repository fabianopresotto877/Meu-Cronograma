import type { ScheduleTask } from "@/types";

export function WeeklySummary({ tasks, overdueCount, period }: { tasks: ScheduleTask[]; overdueCount: number; period: string }) {
  const completed = tasks.filter((task) => task.completed).length;
  const progress = tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs font-bold text-teal-700 dark:text-teal-300">{period}</p>
      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        <Metric value={tasks.length} label="Atividades" /><Metric value={completed} label="Concluídas" /><Metric value={tasks.length - completed} label="Pendentes" /><Metric value={overdueCount} label="Atrasadas" />
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-teal-600" style={{ width: `${progress}%` }} /></div>
    </section>
  );
}

function Metric({ value, label }: { value: number; label: string }) {
  return <div><p className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{value}</p><p className="text-[10px] font-semibold text-slate-400">{label}</p></div>;
}
