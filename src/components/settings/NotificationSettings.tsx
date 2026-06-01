"use client";

import { useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSchedule } from "@/hooks/useSchedule";
import { disablePushNotifications, enablePushNotifications, notificationSupport } from "@/lib/notifications/pushSubscription";

export function NotificationSettings() {
  const { user } = useAuth();
  const { settings, saveSettings } = useSchedule();
  const [message, setMessage] = useState<string>();
  const permission = typeof Notification === "undefined" ? "indisponível" : Notification.permission;
  const support = typeof window === "undefined" ? { supported: false } : notificationSupport();

  async function activate(): Promise<void> {
    if (!user) return setMessage("Entre na sua conta para registrar este dispositivo.");
    try {
      await enablePushNotifications(user.id);
      setMessage("Notificações ativadas neste dispositivo.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível ativar as notificações.");
    }
  }

  async function deactivate(): Promise<void> {
    if (!user) return;
    await disablePushNotifications(user.id);
    setMessage("Notificações desativadas neste dispositivo.");
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Notificações</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">A permissão depende do navegador e do sistema operacional. Ela só será solicitada ao ativar.</p>
      <p className="mt-3 text-xs font-bold text-slate-600 dark:text-slate-300">Status: {permission}</p>
      {!support.supported && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{support.reason}</p>}
      <label className="form-label mt-4">
        Lembrete padrão
        <select className="form-input" value={settings.defaultReminderMinutes} onChange={(event) => void saveSettings({ ...settings, defaultReminderMinutes: Number(event.target.value) })}>
          <option value={0}>No horário da atividade</option><option value={5}>5 minutos antes</option><option value={10}>10 minutos antes</option><option value={15}>15 minutos antes</option><option value={30}>30 minutos antes</option><option value={60}>1 hora antes</option>
        </select>
      </label>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={!support.supported} className="primary-button inline-flex items-center gap-2 disabled:opacity-50" onClick={() => void activate()}><Bell size={15} /> Ativar notificações</button>
        <button type="button" className="secondary-button inline-flex items-center gap-2" onClick={() => void deactivate()}><BellOff size={15} /> Desativar neste dispositivo</button>
      </div>
      {message && <p role="status" className="mt-3 text-xs font-semibold text-teal-700 dark:text-teal-300">{message}</p>}
    </section>
  );
}
