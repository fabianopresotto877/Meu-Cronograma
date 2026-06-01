"use client";

import { Cloud, CloudOff, LoaderCircle, TriangleAlert } from "lucide-react";
import { useSchedule } from "@/hooks/useSchedule";

export function SyncStatusIndicator() {
  const { syncStatus } = useSchedule();
  const content = {
    local: { label: "Somente neste dispositivo", icon: Cloud, className: "text-slate-400" },
    synced: { label: "Tudo sincronizado", icon: Cloud, className: "text-teal-600 dark:text-teal-300" },
    syncing: { label: "Sincronizando alterações...", icon: LoaderCircle, className: "animate-spin text-teal-600" },
    offline: { label: "Offline. Alterações salvas localmente.", icon: CloudOff, className: "text-amber-600" },
    error: { label: "Falha ao sincronizar. Tentaremos novamente.", icon: TriangleAlert, className: "text-rose-600" },
  }[syncStatus];
  const Icon = content.icon;
  return <span title={content.label} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${content.className}`}><Icon size={14} /> {content.label}</span>;
}
