"use client";

import { formatLongDate } from "@/lib/date";
import type { FreeSlot } from "@/types";

export function FreeSlotSuggestions({ slots, onConfirm, onClose }: { slots: FreeSlot[]; onConfirm: (slot: FreeSlot) => void; onClose: () => void }) {
  return (
    <div className="rounded-2xl bg-teal-50 p-4 dark:bg-teal-950/40">
      <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-extrabold text-teal-800 dark:text-teal-200">Próximos horários livres</h3><button type="button" onClick={onClose} className="text-xs font-bold text-slate-500">Fechar</button></div>
      {slots.length === 0 ? <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Não encontramos um horário livre nos próximos sete dias.</p> : (
        <div className="mt-3 space-y-2">
          {slots.map((slot) => <div key={`${slot.date}-${slot.startTime}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 dark:bg-slate-900"><div><p className="text-xs font-bold text-slate-700 dark:text-slate-200">{formatLongDate(slot.date)}</p><p className="text-xs text-slate-500">{slot.startTime} — {slot.endTime}</p></div><button type="button" className="primary-button" onClick={() => onConfirm(slot)}>Confirmar horário</button></div>)}
        </div>
      )}
    </div>
  );
}
