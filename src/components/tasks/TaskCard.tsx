"use client";

import { useState } from "react";
import { Bell, Check, ChevronDown, ChevronUp, Pencil, Repeat2, Trash2 } from "lucide-react";
import { CategoryBadge } from "@/components/tasks/CategoryBadge";
import { PriorityIndicator } from "@/components/tasks/PriorityIndicator";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useSchedule } from "@/hooks/useSchedule";
import type { RecurrenceScope, ScheduleTask } from "@/types";

export function TaskCard({ task, onEdit, highlighted = false }: { task: ScheduleTask; onEdit: (task: ScheduleTask) => void; highlighted?: boolean }) {
  const { categories, deleteTask, toggleTask } = useSchedule();
  const [showDetails, setShowDetails] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteScope, setDeleteScope] = useState<RecurrenceScope>("only");
  const category = categories.find((item) => item.id === task.categoryId);

  return (
    <>
      <article className={`rounded-2xl border bg-white p-4 shadow-sm transition-opacity dark:bg-slate-900 ${
        highlighted ? "ring-2 ring-teal-500 " : ""
      }${
        task.completed ? "border-slate-200 opacity-65 dark:border-slate-800" : "border-slate-200 dark:border-slate-700"
      }`}>
        <div className="flex gap-3">
          <button
            type="button"
            aria-label={task.completed ? "Marcar como pendente" : "Marcar como concluída"}
            aria-pressed={task.completed}
            onClick={() => void toggleTask(task)}
            className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors ${
              task.completed ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 hover:border-teal-600 dark:border-slate-600"
            }`}
          >
            {task.completed && <Check size={14} strokeWidth={3} />}
          </button>

          <div className="min-w-0 flex-1">
            {task.hasTime && <p className="mb-1 text-xs font-bold text-teal-700 dark:text-teal-300">{task.startTime} — {task.endTime}</p>}
            <h3 className={`text-sm font-bold text-slate-800 dark:text-slate-100 ${task.completed ? "line-through" : ""}`}>{task.title}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <CategoryBadge category={category} />
              <PriorityIndicator priority={task.priority} />
              {task.recurrenceGroupId && <Repeat2 aria-label="Atividade recorrente" className="text-slate-400" size={14} />}
              {task.reminderEnabled && <Bell aria-label="Lembrete ativo" className="text-teal-600 dark:text-teal-300" size={14} />}
            </div>
            {task.notes && !showDetails && <p className="mt-2 truncate text-xs text-slate-500 dark:text-slate-400">{task.notes}</p>}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-end gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
          {task.notes && (
            <button type="button" onClick={() => setShowDetails((value) => !value)} className="task-action mr-auto">
              {showDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              Detalhes
            </button>
          )}
          <button type="button" aria-label="Editar atividade" onClick={() => onEdit(task)} className="task-action"><Pencil size={15} /> Editar</button>
          <button type="button" aria-label="Excluir atividade" onClick={() => setConfirmDelete(true)} className="task-action text-rose-600 dark:text-rose-300"><Trash2 size={15} /></button>
        </div>

        {showDetails && task.notes && <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{task.notes}</p>}
      </article>

      {confirmDelete && (
        <ConfirmDialog
          title="Excluir atividade"
          description="Esta ação remove a atividade do seu cronograma."
          confirmLabel="Excluir"
          onClose={() => setConfirmDelete(false)}
          onConfirm={async () => {
            await deleteTask(task, deleteScope);
            setConfirmDelete(false);
          }}
        >
          {task.recurrenceGroupId && (
            <div className="space-y-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
              <DeleteOption value="only" checked={deleteScope === "only"} onChange={setDeleteScope}>Somente esta atividade</DeleteOption>
              <DeleteOption value="future" checked={deleteScope === "future"} onChange={setDeleteScope}>Esta e as próximas ocorrências</DeleteOption>
              <DeleteOption value="all" checked={deleteScope === "all"} onChange={setDeleteScope}>Todas as ocorrências</DeleteOption>
            </div>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

function DeleteOption({ value, checked, onChange, children }: {
  value: RecurrenceScope;
  checked: boolean;
  onChange: (scope: RecurrenceScope) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
      <input type="radio" name="delete-scope" checked={checked} onChange={() => onChange(value)} className="accent-teal-700" />
      {children}
    </label>
  );
}
