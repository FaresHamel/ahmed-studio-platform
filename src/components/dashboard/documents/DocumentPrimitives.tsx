"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { X } from "lucide-react";

export const documentInput =
  "dashboard-input min-h-10 w-full px-3 py-2 text-[13px]";

export const documentLabel = "mb-2 block text-[13px] font-medium";

export function documentDate(value: string | null, dateOnly = false): string {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date not available";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    ...(dateOnly ? { timeZone: "UTC" } : { timeStyle: "short" as const })
  }).format(date);
}

export function safeDocumentUrl(value: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function DocumentSection({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="min-w-0 overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface"
    >
      <header className="border-b border-dashboard-border px-5 py-4">
        <h2 id={id} className="text-[15px] font-semibold">
          {title}
        </h2>
      </header>

      <div className="p-5">{children}</div>
    </section>
  );
}

export function DocumentField({
  label,
  value
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-dashboard-muted">{label}</dt>

      <dd className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6">
        {value || "Not recorded"}
      </dd>
    </div>
  );
}

export function DocumentDialog({
  title,
  busy,
  onClose,
  children
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (dialog && !dialog.open) dialog.showModal();

    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-dashboard-border bg-dashboard-surface p-0 text-dashboard-text shadow-xl backdrop:bg-black/45"
    >
      <header className="flex items-center justify-between gap-3 border-b border-dashboard-border px-5 py-4">
        <h2 id={id} className="text-[15px] font-semibold">
          {title}
        </h2>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close dialog"
          className="rounded-lg p-2 text-dashboard-muted hover:bg-dashboard-hover disabled:opacity-40"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>

      {children}
    </dialog>
  );
}
