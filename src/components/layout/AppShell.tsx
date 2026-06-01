"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { usePathname } from "next/navigation";
import { BottomNavigation } from "@/components/layout/BottomNavigation";
import { Modal } from "@/components/ui/Modal";
import { TaskForm } from "@/components/tasks/TaskForm";
import { LocalDataMigrationDialog } from "@/components/sync/LocalDataMigrationDialog";
import { SyncStatusIndicator } from "@/components/sync/SyncStatusIndicator";
import { useSchedule } from "@/hooks/useSchedule";
import { todayKey } from "@/lib/date";
import type { ScheduleTask } from "@/types";

interface TaskModalContextValue {
  openCreateTask: (date?: string, suggestedTime?: { startTime: string; endTime: string }) => void;
  openEditTask: (task: ScheduleTask) => void;
}

const TaskModalContext = createContext<TaskModalContextValue | undefined>(undefined);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { storageError } = useSchedule();
  const [modal, setModal] = useState<{ date: string; task?: ScheduleTask; suggestedTime?: { startTime: string; endTime: string } }>();

  const taskModal = useMemo(() => ({
    openCreateTask: (date = todayKey(), suggestedTime?: { startTime: string; endTime: string }) => setModal({ date, suggestedTime }),
    openEditTask: (task: ScheduleTask) => setModal({ date: task.date, task }),
  }), []);

  return (
    <TaskModalContext.Provider value={taskModal}>
      <div className="min-h-screen bg-stone-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
        <div className="mx-auto flex min-h-screen max-w-6xl gap-6 px-4 pb-24 pt-5 sm:px-6 md:pb-6 md:pt-7">
          <aside className="hidden md:block">
            <div className="sticky top-7">
              <div className="mb-4 px-3">
                <p className="text-lg font-extrabold tracking-tight text-slate-800 dark:text-white">Meu Cronograma</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Sua agenda, no seu ritmo.</p>
                <div className="mt-3"><SyncStatusIndicator /></div>
              </div>
              <BottomNavigation />
            </div>
          </aside>

          <main className="min-w-0 flex-1">
            <div className="mb-4 md:hidden"><SyncStatusIndicator /></div>
            {storageError && (
              <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {storageError}
              </p>
            )}
            {children}
          </main>
        </div>

        <div className="md:hidden"><BottomNavigation /></div>
        {!["/settings", "/auth"].includes(pathname) && (
          <button type="button" onClick={() => taskModal.openCreateTask()} aria-label="Adicionar atividade" className="fixed bottom-20 right-5 z-20 grid h-14 w-14 place-items-center rounded-full bg-teal-700 text-white shadow-lg transition-colors hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-300 dark:bg-teal-600 md:bottom-7 md:right-7">
            <Plus size={24} />
          </button>
        )}

        {modal && (
          <Modal title={modal.task ? "Editar atividade" : "Nova atividade"} onClose={() => setModal(undefined)} size="large">
            <TaskForm initialDate={modal.date} initialStartTime={modal.suggestedTime?.startTime} initialEndTime={modal.suggestedTime?.endTime} task={modal.task} onClose={() => setModal(undefined)} />
          </Modal>
        )}
        <LocalDataMigrationDialog />
      </div>
    </TaskModalContext.Provider>
  );
}

export function useTaskModal(): TaskModalContextValue {
  const context = useContext(TaskModalContext);
  if (!context) throw new Error("useTaskModal deve ser usado dentro de AppShell.");
  return context;
}
