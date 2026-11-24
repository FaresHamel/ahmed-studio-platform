"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export const hardwareInput =
  "dashboard-input min-h-10 w-full px-3 py-2 text-[13px]";

export const hardwareLabel = "mb-2 block text-[13px] font-medium";

interface HardwareDialogProps {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function HardwareDialog({
  title,
  busy,
  onClose,
  children
}: HardwareDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) onClose();
      }}
      className="
        m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl
        overflow-y-auto rounded-xl border border-dashboard-border
        bg-dashboard-surface p-0 text-dashboard-text
        backdrop:bg-black/45
      "
    >
      <header className="flex items-center justify-between gap-4 border-b border-dashboard-border px-5 py-4">
        <h2 id={titleId} className="text-[15px] font-semibold">
          {title}
        </h2>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close dialog"
          className="
            inline-flex size-9 shrink-0 items-center justify-center
            rounded-lg text-dashboard-muted
            hover:bg-dashboard-hover hover:text-dashboard-text
            focus-visible:outline-2 focus-visible:outline-dashboard-focus
            disabled:opacity-40
          "
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="p-5">{children}</div>
    </dialog>
  );
}
