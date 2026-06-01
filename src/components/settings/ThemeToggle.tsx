"use client";

import { Laptop, Moon, Sun } from "lucide-react";
import type { AppSettings } from "@/types";

const THEMES = [
  { value: "light" as const, label: "Claro", icon: Sun },
  { value: "dark" as const, label: "Escuro", icon: Moon },
  { value: "system" as const, label: "Automático", icon: Laptop },
];

export function ThemeToggle({ value, onChange }: { value: AppSettings["theme"]; onChange: (theme: AppSettings["theme"]) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {THEMES.map(({ value: theme, label, icon: Icon }) => (
        <button
          type="button"
          key={theme}
          onClick={() => onChange(theme)}
          aria-pressed={value === theme}
          className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-xs font-bold transition-colors ${
            value === theme
              ? "border-teal-700 bg-teal-50 text-teal-700 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200"
              : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
          }`}
        >
          <Icon size={17} />
          {label}
        </button>
      ))}
    </div>
  );
}
