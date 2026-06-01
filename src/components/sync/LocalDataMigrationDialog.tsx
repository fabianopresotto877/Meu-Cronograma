"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { createBackup, downloadBackup } from "@/lib/backup";
import { useSchedule } from "@/hooks/useSchedule";

export function LocalDataMigrationDialog() {
  const { migrationNeeded, resolveLocalMigration } = useSchedule();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  if (!migrationNeeded) return null;

  async function resolve(action: "import" | "skip"): Promise<void> {
    setBusy(true);
    try {
      await resolveLocalMigration(action);
    } catch {
      setMessage("Não foi possível concluir a importação. Seus dados locais continuam preservados.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Atividades salvas neste dispositivo" onClose={() => undefined}>
      <div className="space-y-4 p-5">
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">Encontramos atividades locais. Deseja adicioná-las à sua conta? Nada será apagado automaticamente.</p>
        {message && <p role="alert" className="text-sm font-semibold text-rose-600">{message}</p>}
        <button type="button" disabled={busy} className="primary-button w-full" onClick={() => void resolve("import")}>Importar dados locais</button>
        <button type="button" disabled={busy} className="secondary-button w-full" onClick={() => void resolve("skip")}>Continuar sem importar</button>
        <button type="button" className="task-action mx-auto" onClick={() => void createBackup().then(downloadBackup)}><Download size={15} /> Exportar backup antes de continuar</button>
      </div>
    </Modal>
  );
}
