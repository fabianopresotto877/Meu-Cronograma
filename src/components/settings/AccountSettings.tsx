"use client";

import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function AccountSettings() {
  const { configured, profile, signOut } = useAuth();
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex items-start gap-3">
        <UserRound className="mt-0.5 text-teal-700 dark:text-teal-300" size={20} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Conta e sincronização</h2>
          {profile ? (
            <>
              <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">{profile.name}</p>
              <p className="text-xs text-slate-500">{profile.email}</p>
              <button type="button" onClick={() => void signOut()} className="secondary-button mt-4 inline-flex items-center gap-2"><LogOut size={15} /> Sair da conta</button>
            </>
          ) : (
            <>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{configured ? "Entre para sincronizar tarefas entre seus dispositivos." : "O modo local está ativo. Configure o Supabase para habilitar contas."}</p>
              <Link href="/auth" className="primary-button mt-4 inline-flex items-center">Entrar ou criar conta</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
