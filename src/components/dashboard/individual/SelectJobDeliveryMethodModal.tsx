"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

import { useDeliveryMethods } from "@/hooks/individual/useDeliveryMethods";

interface Props {
  currentMethodId: string | null;
  busy: boolean;
  error: string | null;
  onSubmit: (methodId: string) => Promise<void>;
  onClose: () => void;
}

export default function SelectJobDeliveryMethodModal({
  currentMethodId,
  busy,
  error,
  onSubmit,
  onClose
}: Props) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedId, setSelectedId] = useState(currentMethodId ?? "");

  const methods = useDeliveryMethods();

  const selectedAvailable = methods.methods.some(
    (method) => method.id === selectedId
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    if (dialog && !dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog?.open) dialog.close();
    };
  }, []);

  function close() {
    if (!busy) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-[10px] border border-dashboard-border bg-dashboard-surface text-dashboard-text shadow-xl backdrop:bg-black/50"
    >
      <header className="flex items-center justify-between gap-3 border-b border-dashboard-border px-5 py-4">
        <h2 id={`${id}-title`} className="text-base font-semibold">
          {currentMethodId ? "Change delivery method" : "Set delivery method"}
        </h2>

        <button
          type="button"
          disabled={busy}
          onClick={close}
          aria-label="Close delivery method selection"
          className="inline-flex size-8 items-center justify-center rounded-[10px] text-dashboard-muted hover:bg-color-hove focus-visible:outline-2 focus-visible:outline-dashboard-focus disabled:opacity-40"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <form
        aria-busy={busy}
        className="space-y-5 p-5"
        onSubmit={(event) => {
          event.preventDefault();

          if (!busy && selectedAvailable) {
            void onSubmit(selectedId);
          }
        }}
      >
        <p className="text-sm leading-6 text-dashboard-muted">
          Select how the customer wants to receive the digitized files for this
          Individual job, including materials from all related boxes.
        </p>

        <div>
          <label
            htmlFor={`${id}-method`}
            className="mb-2 block text-sm font-medium"
          >
            Delivery method
          </label>

          <select
            id={`${id}-method`}
            required
            disabled={busy || methods.loading}
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            className="dashboard-input min-h-12 px-3 pr-8"
          >
            <option value="" disabled>
              {methods.loading ? "Loading methods…" : "Select delivery method"}
            </option>

            {currentMethodId &&
              !methods.loading &&
              !methods.methods.some(
                (method) => method.id === currentMethodId
              ) && (
                <option value={currentMethodId} disabled>
                  Current method is unavailable
                </option>
              )}

            {methods.methods.map((method) => (
              <option key={method.id} value={method.id}>
                {method.name}
              </option>
            ))}
          </select>
        </div>

        {!methods.loading && !methods.error && methods.methods.length === 0 && (
          <p className="rounded-[10px] bg-color-hove p-3 text-sm text-dashboard-muted">
            No delivery methods available. Close this dialog and use Add
            delivery method first.
          </p>
        )}

        {methods.error && (
          <div role="alert" className="space-y-2">
            <p className="text-sm text-dashboard-red">{methods.error}</p>

            <button
              type="button"
              disabled={busy}
              onClick={() => void methods.refresh()}
              className="dashboard-btn-secondary"
            >
              Try again
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-dashboard-red">
            {error}
          </p>
        )}

        <footer className="flex justify-end gap-2 border-t border-dashboard-border pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={close}
            className="dashboard-btn-secondary"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={busy || methods.loading || !selectedAvailable}
            className="dashboard-btn-primary"
          >
            {busy ? "Saving…" : "Save delivery method"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
