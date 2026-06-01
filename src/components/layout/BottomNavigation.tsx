"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ListChecks, Settings2, Sun } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Hoje", icon: Sun },
  { href: "/calendar", label: "Calendário", icon: CalendarDays },
  { href: "/tasks", label: "Tarefas", icon: ListChecks },
  { href: "/settings", label: "Ajustes", icon: Settings2 },
];

export function BottomNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 md:static md:w-52 md:rounded-3xl md:border md:p-3">
      <div className="mx-auto grid max-w-lg grid-cols-4 md:flex md:max-w-none md:flex-col md:gap-1">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-semibold transition-colors md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm ${
                active
                  ? "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300"
                  : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={19} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
