'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { TaskStatus } from '@/types/tasks';
export const taskInput = 'dashboard-input min-h-10 w-full px-3 py-2 text-[13px]';
export const taskLabel = 'mb-2 block text-[13px] font-medium';
export function taskDate(value: string | null, dateOnly = false) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date not available';
  return new Intl.DateTimeFormat('en-GB', {dateStyle:'medium', ...(dateOnly ? {timeZone:'UTC'} : {timeStyle:'short' as const})}).format(date);
}
export function safeTaskUrl(value: string | null) {
  try { const url = new URL(value || ''); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; } catch { return null; }
}
export function TaskStatusBadge({status}: {status: TaskStatus}) {
  const styles = {open: ['Open', 'bg-dashboard-hover text-dashboard-muted'], in_progress: ['In progress', 'bg-dashboard-blue-soft text-dashboard-blue'], done: ['Done', 'bg-dashboard-green-soft text-dashboard-green']};
  const entry = styles[status] ?? ['Needs review', 'bg-dashboard-amber-soft text-dashboard-amber'];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${entry[1]}`}>{entry[0]}</span>;
}
export function TaskSection({title, children}: {title: string; children: ReactNode}) {
  const id = useId();
  return <section aria-labelledby={id} className="min-w-0 overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface">
    <header className="border-b border-dashboard-border px-5 py-4"><h2 id={id} className="text-[15px] font-semibold">{title}</h2></header>
    <div className="p-5">{children}</div>
  </section>;
}
export function TaskDialog({title, busy, onClose, children}: {title: string; busy: boolean; onClose: () => void; children: ReactNode}) {
  const ref = useRef<HTMLDialogElement | null>(null); const id = useId();
  useEffect(() => { const dialog = ref.current; if (dialog && !dialog.open) dialog.showModal(); return () => dialog?.close(); }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={(event) => {event.preventDefault(); if (!busy) onClose();}}
    className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-dashboard-border bg-dashboard-surface p-0 text-dashboard-text shadow-xl backdrop:bg-black/45">
    <header className="flex items-center justify-between gap-3 border-b border-dashboard-border px-5 py-4"><h2 id={id} className="text-[15px] font-semibold">{title}</h2>
      <button type="button" disabled={busy} onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 hover:bg-dashboard-hover"><X size={16}/></button></header>
    {children}
  </dialog>;
}
