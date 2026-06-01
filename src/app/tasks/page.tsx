"use client";

import { useMemo, useState } from "react";
import { addDays } from "date-fns";
import { ListFilter } from "lucide-react";
import { useTaskModal } from "@/components/layout/AppShell";
import { FilterBar } from "@/components/tasks/FilterBar";
import { TaskList } from "@/components/tasks/TaskList";
import { LoadingState } from "@/components/ui/LoadingState";
import { useSchedule } from "@/hooks/useSchedule";
import { compareTasksByTime, dateToLocalKey, todayKey } from "@/lib/date";
import type { TaskFilters } from "@/types";

const INITIAL_FILTERS: TaskFilters = {
  search: "",
  categoryId: "all",
  status: "pending",
  priority: "all",
  period: "30days",
};

export default function TasksPage() {
  const { tasks, categories, loading } = useSchedule();
  const { openEditTask } = useTaskModal();
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const filteredTasks = useMemo(() => {
    const today = todayKey();
    const periodEnd = filters.period === "7days"
      ? dateToLocalKey(addDays(new Date(), 7))
      : filters.period === "30days"
        ? dateToLocalKey(addDays(new Date(), 30))
        : undefined;
    const search = filters.search.trim().toLocaleLowerCase("pt-BR");

    return tasks.filter((task) => {
      if (search && !`${task.title} ${task.notes ?? ""}`.toLocaleLowerCase("pt-BR").includes(search)) return false;
      if (filters.categoryId === "uncategorized" && task.categoryId) return false;
      if (filters.categoryId !== "all" && filters.categoryId !== "uncategorized" && task.categoryId !== filters.categoryId) return false;
      if (filters.status === "pending" && task.completed) return false;
      if (filters.status === "completed" && !task.completed) return false;
      if (filters.priority !== "all" && task.priority !== filters.priority) return false;
      if (filters.period === "today" && task.date !== today) return false;
      if (periodEnd && (task.date < today || task.date > periodEnd)) return false;
      return true;
    }).sort(compareTasksByTime);
  }, [filters, tasks]);

  if (loading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5">
        <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">Visão completa</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Tarefas</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Encontre e organize tudo o que está no cronograma.</p>
      </header>

      <FilterBar filters={filters} categories={categories} onChange={setFilters} />

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-700 dark:text-slate-200"><ListFilter size={16} /> Resultados</h2>
          <span className="text-xs font-semibold text-slate-400">{filteredTasks.length} atividades</span>
        </div>
        <TaskList tasks={filteredTasks} onEdit={openEditTask} emptyTitle="Nenhuma tarefa encontrada" emptyDescription="Ajuste os filtros ou adicione uma nova atividade ao cronograma." />
      </section>
    </div>
  );
}
