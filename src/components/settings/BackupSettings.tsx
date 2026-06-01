"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { createBackup, downloadBackup, restoreBackup } from "@/lib/backup";
import { useSchedule } from "@/hooks/useSchedule";
import type { BackupData } from "@/types";

export function BackupSettings() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { reloadLocalData } = useSchedule();
  const [message, setMessage] = useState<string>();
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Backup local</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Exporte um arquivo JSON ou restaure dados salvos anteriormente.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="secondary-button inline-flex items-center gap-2" onClick={() => void createBackup().then(downloadBackup)}><Download size={15} /> Exportar JSON</button>
        <button type="button" className="secondary-button inline-flex items-center gap-2" onClick={() => inputRef.current?.click()}><Upload size={15} /> Importar JSON</button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          void file.text().then((text) => restoreBackup(JSON.parse(text) as BackupData)).then(reloadLocalData).then(() => setMessage("Backup importado com sucesso.")).catch(() => setMessage("Não foi possível importar este arquivo."));
        }}
      />
      {message && <p role="status" className="mt-3 text-xs font-semibold text-teal-700 dark:text-teal-300">{message}</p>}
    </section>
  );
}
