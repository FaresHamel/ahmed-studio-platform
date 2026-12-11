"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";

import { useDeliveryMethods } from "@/hooks/individual/useDeliveryMethods";

export default function CreateDeliveryMethodModal({
  onClose
}: {
  onClose: () => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const methods = useDeliveryMethods();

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
    if (!methods.saving) onClose();
  }

  async function submit() {
    const method = await methods.create(name);

    if (method) {
      toast.success("Delivery method created.");
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-[10px] border border-dashboard-border bg-dashboard-surface text-dashboard-text shadow-xl backdrop:bg-black/50"
    >
      <header className="flex items-center justify-between gap-3 border-b border-dashboard-border px-5 py-4">
        <h2 id={`${id}-title`} className="text-base font-semibold">
          Add delivery method
        </h2>

        <button
          type="button"
          disabled={methods.saving}
          onClick={close}
          aria-label="Close add delivery method"
          className="inline-flex size-8 items-center justify-center rounded-[10px] text-dashboard-muted hover:bg-color-hove focus-visible:outline-2 focus-visible:outline-dashboard-focus disabled:opacity-40"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <form
        aria-busy={methods.saving}
        className="space-y-5 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <p className="text-sm leading-6 text-dashboard-muted">
          The new method will be available when creating Individual jobs.
        </p>

        <div>
          <label
            htmlFor={`${id}-name`}
            className="mb-2 block text-sm font-medium"
          >
            Delivery method name
          </label>

          <input
            id={`${id}-name`}
            autoFocus
            required
            minLength={2}
            maxLength={80}
            disabled={methods.saving}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              methods.clearError();
            }}
            placeholder="e.g. USB flash drive"
            className="dashboard-input min-h-11 px-3"
          />
        </div>

        {methods.saveError && (
          <p role="alert" className="text-sm text-dashboard-red">
            {methods.saveError}
          </p>
        )}

        <footer className="flex justify-end gap-2 border-t border-dashboard-border pt-4">
          <button
            type="button"
            disabled={methods.saving}
            onClick={close}
            className="dashboard-btn-secondary"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={methods.saving || name.trim().length < 2}
            className="dashboard-btn-primary"
          >
            {methods.saving ? "Saving…" : "Create method"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
