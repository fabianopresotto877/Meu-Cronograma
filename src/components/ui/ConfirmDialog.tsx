"use client";

import { Modal } from "@/components/ui/Modal";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel?: string;
  children?: React.ReactNode;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Confirmar",
  children,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-5 p-5">
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>
        {children}
        <div className="flex gap-3">
          <button type="button" className="secondary-button flex-1" onClick={onClose}>Cancelar</button>
          <button type="button" className="danger-button flex-1" onClick={() => void onConfirm()}>{confirmLabel}</button>
        </div>
      </div>
    </Modal>
  );
}
