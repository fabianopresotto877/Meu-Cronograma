"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { CATEGORY_COLORS } from "@/constants/categories";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { useSchedule } from "@/hooks/useSchedule";
import type { Category } from "@/types";

const CATEGORY_ICONS = [
  { value: "", label: "Sem ícone" },
  { value: "briefcase", label: "Trabalho" },
  { value: "book", label: "Estudo" },
  { value: "home", label: "Casa" },
  { value: "heart", label: "Pessoal" },
  { value: "moon", label: "Descanso" },
  { value: "calendar", label: "Compromissos" },
];

export function CategoryManager() {
  const { categories, saveCategory, deleteCategory } = useSchedule();
  const [editing, setEditing] = useState<Category | "new">();
  const [deleting, setDeleting] = useState<Category>();
  const [replacementId, setReplacementId] = useState("");

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Categorias</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Use cores suaves para separar os tipos de atividade.</p>
          </div>
          <button type="button" className="primary-button inline-flex items-center gap-1.5" onClick={() => setEditing("new")}><Plus size={16} /> Criar</button>
        </div>

        <div className="space-y-2">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{category.name}</span>
              <button type="button" onClick={() => setEditing(category)} className="icon-button h-9 w-9" aria-label={`Editar ${category.name}`}><Pencil size={15} /></button>
              <button type="button" onClick={() => { setDeleting(category); setReplacementId(""); }} className="icon-button h-9 w-9 text-rose-600" aria-label={`Excluir ${category.name}`}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      </section>

      {editing && (
        <CategoryForm
          category={editing === "new" ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSave={async (category) => {
            await saveCategory(category);
            setEditing(undefined);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Excluir categoria"
          description={`As tarefas de “${deleting.name}” não serão apagadas. Escolha para onde elas devem ir.`}
          confirmLabel="Excluir categoria"
          onClose={() => setDeleting(undefined)}
          onConfirm={async () => {
            await deleteCategory(deleting.id, replacementId || undefined);
            setDeleting(undefined);
          }}
        >
          <label className="form-label">
            Nova categoria das tarefas
            <select className="form-input" value={replacementId} onChange={(event) => setReplacementId(event.target.value)}>
              <option value="">Sem categoria</option>
              {categories.filter((category) => category.id !== deleting.id).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}

function CategoryForm({ category, onClose, onSave }: {
  category?: Category;
  onClose: () => void;
  onSave: (category: Category) => Promise<void>;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0]);
  const [icon, setIcon] = useState(category?.icon ?? "");
  const [order, setOrder] = useState(category?.order ?? 0);
  const [error, setError] = useState<string>();

  return (
    <Modal title={category ? "Editar categoria" : "Nova categoria"} onClose={onClose}>
      <form className="space-y-5 p-5" onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError("Informe um nome para a categoria.");
          return;
        }
        void onSave({
          id: category?.id ?? crypto.randomUUID(),
          name: name.trim(),
          color,
          icon: icon || undefined,
          order,
          createdAt: category?.createdAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }}>
        <label className="form-label">Nome<input className="form-input" value={name} onChange={(event) => setName(event.target.value)} autoFocus /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="form-label">
            Ícone opcional
            <select className="form-input" value={icon} onChange={(event) => setIcon(event.target.value)}>
              {CATEGORY_ICONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="form-label">
            Ordem
            <input className="form-input" min={0} type="number" value={order} onChange={(event) => setOrder(Number(event.target.value))} />
          </label>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-slate-700 dark:text-slate-200">Cor</legend>
          <div className="flex flex-wrap gap-3">
            {CATEGORY_COLORS.map((option) => (
              <button key={option} type="button" aria-label={`Cor ${option}`} aria-pressed={color === option} onClick={() => setColor(option)} className={`h-9 w-9 rounded-full border-2 ${color === option ? "border-slate-800 ring-2 ring-slate-300 dark:border-white" : "border-transparent"}`} style={{ backgroundColor: option }} />
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="secondary-button flex-1">Cancelar</button>
          <button type="submit" className="primary-button flex-1">Salvar</button>
        </div>
      </form>
    </Modal>
  );
}
