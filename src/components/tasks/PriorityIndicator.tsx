import type { TaskPriority } from "@/types";

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
};

export function PriorityIndicator({ priority }: { priority: TaskPriority }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
      <span className={`h-2 w-2 rounded-full ${
        priority === "high" ? "bg-rose-500" : priority === "low" ? "bg-slate-300 dark:bg-slate-600" : "bg-amber-400"
      }`} />
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
