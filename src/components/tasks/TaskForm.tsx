"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { useSchedule } from "@/hooks/useSchedule";
import { detectConflicts } from "@/lib/scheduling/detectConflicts";
import type { RecurrenceScope, RecurrenceType, ScheduleTask, TaskDraft, TaskPriority } from "@/types";

const WEEKDAYS = [
  { value: 0, label: "D" },
  { value: 1, label: "S" },
  { value: 2, label: "T" },
  { value: 3, label: "Q" },
  { value: 4, label: "Q" },
  { value: 5, label: "S" },
  { value: 6, label: "S" },
];

interface TaskFormProps {
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  task?: ScheduleTask;
  onClose: () => void;
}

export function TaskForm({ initialDate, initialStartTime, initialEndTime, task, onClose }: TaskFormProps) {
  const { categories, createTask, updateTask, tasks, settings } = useSchedule();
  const [title, setTitle] = useState(task?.title ?? "");
  const [date, setDate] = useState(task?.date ?? initialDate);
  const [hasTime, setHasTime] = useState(task?.hasTime ?? Boolean(initialStartTime && initialEndTime));
  const [startTime, setStartTime] = useState(task?.startTime ?? initialStartTime ?? "08:00");
  const [endTime, setEndTime] = useState(task?.endTime ?? initialEndTime ?? "09:00");
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? "");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "normal");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>(task?.recurrenceType ?? "none");
  const [weekdays, setWeekdays] = useState<number[]>(task?.recurrenceWeekdays ?? []);
  const [scope, setScope] = useState<RecurrenceScope>("only");
  const [reminderEnabled, setReminderEnabled] = useState(task?.reminderEnabled ?? false);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(task?.reminderMinutesBefore ?? settings.defaultReminderMinutes);
  const [pendingDraft, setPendingDraft] = useState<TaskDraft>();
  const [conflictCount, setConflictCount] = useState(0);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const isRecurringEdit = Boolean(task?.recurrenceGroupId);

  function toggleWeekday(weekday: number): void {
    setWeekdays((current) => (
      current.includes(weekday) ? current.filter((day) => day !== weekday) : [...current, weekday]
    ));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setError("Informe um título para a atividade.");
      return;
    }

    if (hasTime && (!startTime || !endTime)) {
      setError("Informe os horários de início e fim.");
      return;
    }

    if (recurrenceType === "custom_weekdays" && weekdays.length === 0) {
      setError("Selecione pelo menos um dia da semana para repetir.");
      return;
    }

    const draft: TaskDraft = {
      title: normalizedTitle,
      date,
      hasTime,
      startTime: hasTime ? startTime : undefined,
      endTime: hasTime ? endTime : undefined,
      categoryId: categoryId || undefined,
      priority,
      notes: notes.trim() || undefined,
      recurrenceType,
      recurrenceWeekdays: recurrenceType === "custom_weekdays" ? weekdays : undefined,
      reminderEnabled: hasTime && reminderEnabled,
      reminderMinutesBefore: hasTime && reminderEnabled ? reminderMinutesBefore : undefined,
    };

    const conflicts = detectConflicts(tasks, draft, task?.id);
    if (conflicts.length > 0) {
      setPendingDraft(draft);
      setConflictCount(conflicts.length);
      return;
    }
    await persistDraft(draft);
  }

  async function persistDraft(draft: TaskDraft): Promise<void> {
    setSaving(true);
    setError(undefined);
    try {
      if (task) {
        await updateTask(task, draft, scope);
      } else {
        await createTask(draft);
      }
      onClose();
    } catch {
      setError("Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="space-y-5 p-5" onSubmit={handleSubmit}>
      <label className="form-label">
        Título da atividade
        <input className="form-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex.: Estudar inglês" autoFocus />
      </label>

      <label className="form-label">
        Data
        <input className="form-input" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
      </label>

      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
        <input className="h-5 w-5 accent-teal-700" type="checkbox" checked={hasTime} onChange={(event) => setHasTime(event.target.checked)} />
        Definir horário
      </label>

      {hasTime && (
        <div>
          <div className="grid grid-cols-2 gap-3">
            <label className="form-label">
              Início
              <input className="form-input" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required />
            </label>
            <label className="form-label">
              Fim
              <input className="form-input" type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} required />
            </label>
          </div>
          {endTime <= startTime ? <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">O fim será considerado no dia seguinte. Horários iguais reservam 24 horas.</p> : null}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="form-label">
          Categoria
          <select className="form-input" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Sem categoria</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="form-label">
          Prioridade
          <select className="form-input" value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
            <option value="low">Baixa</option>
            <option value="normal">Normal</option>
            <option value="high">Alta</option>
          </select>
        </label>
      </div>

      <label className="form-label">
        Observações
        <textarea className="form-input min-h-24 resize-y" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Detalhes opcionais" />
      </label>

      <label className="form-label">
        Recorrência
        <select
          className="form-input disabled:cursor-not-allowed disabled:opacity-60"
          value={recurrenceType}
          onChange={(event) => setRecurrenceType(event.target.value as RecurrenceType)}
          disabled={isRecurringEdit}
        >
          <option value="none">Não repetir</option>
          <option value="daily">Todos os dias</option>
          <option value="weekly">Toda semana</option>
          <option value="custom_weekdays">Dias personalizados da semana</option>
        </select>
      </label>

      {recurrenceType === "custom_weekdays" && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Dias da semana</legend>
          <div className="flex gap-2">
            {WEEKDAYS.map((weekday) => (
              <button
                key={weekday.value}
                type="button"
                aria-label={`Dia ${weekday.label}`}
                aria-pressed={weekdays.includes(weekday.value)}
                onClick={() => toggleWeekday(weekday.value)}
                disabled={isRecurringEdit}
                className={`grid h-10 w-10 place-items-center rounded-full text-sm font-bold transition-colors ${
                  weekdays.includes(weekday.value)
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {weekday.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
        <legend className="px-1 text-sm font-bold text-slate-700 dark:text-slate-200">Lembrete</legend>
        <label className="mt-2 flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <input className="h-5 w-5 accent-teal-700" type="checkbox" checked={reminderEnabled} disabled={!hasTime} onChange={(event) => setReminderEnabled(event.target.checked)} />
          Receber lembrete antes desta atividade
        </label>
        {!hasTime && <p className="mt-2 text-xs text-slate-500">Defina um horário para ativar um lembrete.</p>}
        {hasTime && reminderEnabled && (
          <label className="form-label mt-3">
            Quando lembrar
            <select className="form-input" value={reminderMinutesBefore} onChange={(event) => setReminderMinutesBefore(Number(event.target.value))}>
              <option value={0}>No horário da atividade</option>
              <option value={5}>5 minutos antes</option>
              <option value={10}>10 minutos antes</option>
              <option value={15}>15 minutos antes</option>
              <option value={30}>30 minutos antes</option>
              <option value={60}>1 hora antes</option>
            </select>
          </label>
        )}
      </fieldset>

      {isRecurringEdit && (
        <fieldset className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
          <legend className="px-1 text-sm font-bold text-slate-700 dark:text-slate-200">Aplicar alteração em</legend>
          <div className="mt-2 space-y-2">
            <ScopeOption value="only" checked={scope === "only"} onChange={setScope}>Somente esta atividade</ScopeOption>
            <ScopeOption value="future" checked={scope === "future"} onChange={setScope}>Esta e as próximas ocorrências</ScopeOption>
            <ScopeOption value="all" checked={scope === "all"} onChange={setScope}>Todas as ocorrências</ScopeOption>
          </div>
        </fieldset>
      )}

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}
      {pendingDraft && (
        <div role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <p className="font-bold">Já existe {conflictCount === 1 ? "uma atividade" : `${conflictCount} atividades`} neste horário. Deseja salvar mesmo assim?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="secondary-button" onClick={() => setPendingDraft(undefined)}>Escolher outro horário</button>
            <button type="button" className="primary-button" onClick={() => void persistDraft(pendingDraft)}>Salvar mesmo assim</button>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button type="button" className="secondary-button flex-1" onClick={onClose}>Cancelar</button>
        <button type="submit" className="primary-button flex flex-1 items-center justify-center gap-2" disabled={saving}>
          <Save size={17} />
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

function ScopeOption({
  value,
  checked,
  onChange,
  children,
}: {
  value: RecurrenceScope;
  checked: boolean;
  onChange: (scope: RecurrenceScope) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
      <input type="radio" value={value} checked={checked} onChange={() => onChange(value)} className="accent-teal-700" />
      {children}
    </label>
  );
}
