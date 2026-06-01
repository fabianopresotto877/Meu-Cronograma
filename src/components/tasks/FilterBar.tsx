"use client";

import { Search } from "lucide-react";
import type { Category, TaskFilters, TaskPriority } from "@/types";

export function FilterBar({
  filters,
  categories,
  onChange,
}: {
  filters: TaskFilters;
  categories: Category[];
  onChange: (filters: TaskFilters) => void;
}) {
  function update<Key extends keyof TaskFilters>(key: Key, value: TaskFilters[Key]): void {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <label className="relative block">
        <span className="sr-only">Buscar tarefas</span>
        <Search className="pointer-events-none absolute left-3 top-3.5 text-slate-400" size={17} />
        <input className="form-input pl-10" value={filters.search} onChange={(event) => update("search", event.target.value)} placeholder="Buscar por título ou observação" />
      </label>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="form-label text-xs">
          Categoria
          <select className="form-input text-sm" value={filters.categoryId} onChange={(event) => update("categoryId", event.target.value)}>
            <option value="all">Todas</option>
            <option value="uncategorized">Sem categoria</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="form-label text-xs">
          Status
          <select className="form-input text-sm" value={filters.status} onChange={(event) => update("status", event.target.value as TaskFilters["status"])}>
            <option value="all">Todas</option>
            <option value="pending">Pendentes</option>
            <option value="completed">Concluídas</option>
          </select>
        </label>
        <label className="form-label text-xs">
          Prioridade
          <select className="form-input text-sm" value={filters.priority} onChange={(event) => update("priority", event.target.value as "all" | TaskPriority)}>
            <option value="all">Todas</option>
            <option value="high">Alta</option>
            <option value="normal">Normal</option>
            <option value="low">Baixa</option>
          </select>
        </label>
        <label className="form-label text-xs">
          Período
          <select className="form-input text-sm" value={filters.period} onChange={(event) => update("period", event.target.value as TaskFilters["period"])}>
            <option value="today">Hoje</option>
            <option value="7days">Próximos 7 dias</option>
            <option value="30days">Próximos 30 dias</option>
            <option value="all">Todas</option>
          </select>
        </label>
      </div>
    </div>
  );
}
