import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { AppShell } from "@/components/layout/AppShell";
import { PwaRegister } from "@/components/layout/PwaRegister";
import { ScheduleProvider } from "@/hooks/useSchedule";
import { AuthProvider } from "@/hooks/useAuth";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Meu Cronograma",
    template: "%s | Meu Cronograma",
  },
  description: "Agenda pessoal simples para organizar sua rotina por horários.",
  applicationName: "Meu Cronograma",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Meu Cronograma",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <Script id="theme-init" strategy="beforeInteractive">{`
          try {
            const theme = localStorage.getItem("meu-cronograma.theme") || "system";
            const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
            document.documentElement.classList.toggle("dark", dark);
          } catch {}
        `}</Script>
        <AuthProvider>
          <ScheduleProvider>
            <AppShell>{children}</AppShell>
          </ScheduleProvider>
        </AuthProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
