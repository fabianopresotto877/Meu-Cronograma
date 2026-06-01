"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  size?: "normal" | "large";
}

export function Modal({ title, children, onClose, size = "normal" }: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 p-0 sm:items-center sm:p-5" onMouseDown={onClose}>
      <section
        aria-label={title}
        aria-modal="true"
        role="dialog"
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-xl dark:bg-slate-900 sm:rounded-3xl ${
          size === "large" ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="icon-button">
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
