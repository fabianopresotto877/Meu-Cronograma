"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { UserProfile } from "@/types";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user?: User;
  profile?: UserProfile;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function friendlyAuthError(message: string): string {
  if (message.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
  if (message.includes("User already registered")) return "Já existe uma conta com este e-mail.";
  if (message.includes("Password should be")) return "A senha precisa ter pelo menos 6 caracteres.";
  return "Não foi possível concluir a operação. Tente novamente.";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [user, setUser] = useState<User>();
  const [profile, setProfile] = useState<UserProfile>();

  const loadProfile = useCallback(async (nextUser?: User) => {
    if (!nextUser) {
      setProfile(undefined);
      return;
    }
    const client = getSupabaseClient();
    const { data } = await client!.from("profiles").select("id,name,timezone").eq("id", nextUser.id).maybeSingle();
    setProfile({
      id: nextUser.id,
      name: data?.name ?? nextUser.user_metadata.name ?? "Usuário",
      email: nextUser.email ?? "",
      timezone: data?.timezone ?? "America/Sao_Paulo",
    });
  }, []);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;
    let cancelled = false;
    client.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setUser(data.session?.user);
      void loadProfile(data.session?.user);
      setLoading(false);
    });
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user);
      void loadProfile(session?.user);
    });
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await getSupabaseClient()!.auth.signInWithPassword({ email, password });
    if (error) throw new Error(friendlyAuthError(error.message));
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const { error } = await getSupabaseClient()!.auth.signUp({ email, password, options: { data: { name } } });
    if (error) throw new Error(friendlyAuthError(error.message));
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await getSupabaseClient()!.auth.signOut();
    if (error) throw new Error("Não foi possível sair da conta.");
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await getSupabaseClient()!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth?mode=login`,
    });
    if (error) throw new Error(friendlyAuthError(error.message));
  }, []);

  const value = useMemo(() => ({ configured, loading, user, profile, signIn, signUp, signOut, resetPassword }), [
    configured, loading, user, profile, signIn, signUp, signOut, resetPassword,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
