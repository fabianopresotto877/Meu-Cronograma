import { CalendarCheck2 } from "lucide-react";

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-5 py-8 text-center dark:border-slate-700 dark:bg-slate-900/50">
      <CalendarCheck2 className="mx-auto text-slate-400" size={24} />
      <h3 className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-200">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}
