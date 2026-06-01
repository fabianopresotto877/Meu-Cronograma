"use client";

import { useState } from "react";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

type Mode = "login" | "signup" | "reset";

export default function AuthPage() {
  const { configured, user, signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();

  if (!configured) {
    return <AuthNotice text="Configure as variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY para ativar contas e sincronização." />;
  }

  if (user) {
    return <AuthNotice text="Sua conta já está conectada. A sincronização está disponível nos ajustes." />;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(undefined);
    setMessage(undefined);
    try {
      if (mode === "login") await signIn(email, password);
      if (mode === "signup") {
        if (!name.trim()) throw new Error("Informe seu nome.");
        if (password !== confirmation) throw new Error("As senhas não coincidem.");
        await signUp(name.trim(), email, password);
        setMessage("Conta criada. Verifique seu e-mail caso a confirmação esteja ativada.");
      }
      if (mode === "reset") {
        await resetPassword(email);
        setMessage("Enviamos as instruções de recuperação para seu e-mail.");
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível continuar.");
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <header className="mb-5">
        <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">Sincronização segura</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
          {mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Recuperar senha"}
        </h1>
      </header>
      <form className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900" onSubmit={handleSubmit}>
        {mode === "signup" && <label className="form-label">Nome<input className="form-input" value={name} onChange={(event) => setName(event.target.value)} required /></label>}
        <label className="form-label">E-mail<input className="form-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        {mode !== "reset" && <label className="form-label">Senha<input className="form-input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>}
        {mode === "signup" && <label className="form-label">Confirmar senha<input className="form-input" type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></label>}
        {error && <p role="alert" className="text-sm font-semibold text-rose-600">{error}</p>}
        {message && <p role="status" className="text-sm font-semibold text-teal-700 dark:text-teal-300">{message}</p>}
        <button className="primary-button flex w-full items-center justify-center gap-2" type="submit"><LogIn size={17} /> {mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar instruções"}</button>
        <div className="space-y-2 text-center text-xs font-semibold text-slate-500">
          {mode === "login" && <><button type="button" onClick={() => setMode("signup")}>Criar conta</button><br /><button type="button" onClick={() => setMode("reset")}>Esqueci minha senha</button></>}
          {mode !== "login" && <button type="button" onClick={() => setMode("login")}>Voltar para entrar</button>}
        </div>
      </form>
    </div>
  );
}

function AuthNotice({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <p>{text}</p>
      <Link href="/settings" className="mt-4 inline-flex font-bold text-teal-700 dark:text-teal-300">Voltar para ajustes</Link>
    </div>
  );
}
