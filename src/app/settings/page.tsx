"use client";

import { useState } from "react";
import { Database, Trash2 } from "lucide-react";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { ThemeToggle } from "@/components/settings/ThemeToggle";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadingState } from "@/components/ui/LoadingState";
import { useSchedule } from "@/hooks/useSchedule";
import { AccountSettings } from "@/components/settings/AccountSettings";
import { BackupSettings } from "@/components/settings/BackupSettings";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { PlanningSettings } from "@/components/settings/PlanningSettings";
import { ClockViewSettings } from "@/components/settings/ClockViewSettings";
import { createBackup, downloadBackup } from "@/lib/backup";

export default function SettingsPage() {
  const { settings, loading, saveSettings, eraseLocalData } = useSchedule();
  const [confirmErase, setConfirmErase] = useState(false);

  if (loading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5">
        <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">Preferências locais</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Ajustes</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Personalize a agenda e organize as categorias.</p>
      </header>

      <div className="space-y-4">
        <CategoryManager />
        <AccountSettings />
        <NotificationSettings />
        <PlanningSettings />
        <ClockViewSettings />

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Aparência</h2>
          <p className="mb-4 mt-1 text-xs text-slate-500 dark:text-slate-400">Escolha como o aplicativo deve aparecer neste dispositivo.</p>
          <ThemeToggle value={settings.theme} onChange={(theme) => void saveSettings({ ...settings, theme })} />
        </section>
        <BackupSettings />

        <section className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm dark:border-rose-900/60 dark:bg-slate-900 sm:p-5">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 shrink-0 text-rose-600" size={20} />
            <div className="flex-1">
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Dados locais</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Todas as atividades ficam salvas somente neste navegador. Apagar os dados restaura as categorias iniciais.</p>
              <button type="button" onClick={() => setConfirmErase(true)} className="danger-button mt-4 inline-flex items-center gap-2"><Trash2 size={16} /> Apagar todos os dados</button>
            </div>
          </div>
        </section>
      </div>

      {confirmErase && (
        <ConfirmDialog
          title="Apagar todos os dados?"
          description="Todas as tarefas, alterações de categorias e preferências locais serão removidas permanentemente deste dispositivo."
          confirmLabel="Apagar tudo"
          onClose={() => setConfirmErase(false)}
          onConfirm={async () => {
            await eraseLocalData();
            setConfirmErase(false);
          }}
        >
          <button type="button" className="secondary-button w-full" onClick={() => void createBackup().then(downloadBackup)}>Baixar backup antes de apagar</button>
        </ConfirmDialog>
      )}
    </div>
  );
}
