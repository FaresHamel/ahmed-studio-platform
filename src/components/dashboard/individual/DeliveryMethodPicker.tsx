"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useDeliveryMethods } from "@/hooks/individual/useDeliveryMethods";

export function DeliveryMethodPicker({
  value,
  onChange,
  disabled,
  onBusyChange
}: {
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const methods = useDeliveryMethods();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    onBusyChange(methods.saving);

    return () => onBusyChange(false);
  }, [methods.saving, onBusyChange]);

  function open() {
    if (disabled || methods.saving) return;

    setName("");
    methods.clearError();
    dialogRef.current?.showModal();
  }

  function close() {
    if (!methods.saving) {
      dialogRef.current?.close();
    }
  }

  async function save() {
    if (disabled || methods.saving) return;

    const method = await methods.create(name);

    if (method) {
      onChange(method.id);
      dialogRef.current?.close();
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${id}-select`} className="text-sm font-medium">
          Delivery method
          <span className="ml-1 font-normal text-dashboard-muted">
            (optional)
          </span>
        </label>

        <button
          type="button"
          disabled={disabled || methods.saving}
          onClick={open}
          className="inline-flex items-center gap-1.5 rounded-[10px] px-2 py-2 text-xs font-medium text-dashboard-blue hover:bg-color-hove disabled:opacity-50"
        >
          <Plus size={14} aria-hidden="true" />
          Add method
        </button>
      </div>

      <select
        id={`${id}-select`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || methods.saving}
        className="dashboard-input min-h-12 px-3 pr-8"
      >
        <option value="">
          {methods.loading ? "Loading methods…" : "Not selected"}
        </option>

        {methods.methods.map((method) => (
          <option key={method.id} value={method.id}>
            {method.name}
          </option>
        ))}
      </select>

      {methods.error && (
        <div role="alert" className="text-xs text-dashboard-red">
          <p>{methods.error}</p>

          <button
            type="button"
            disabled={disabled}
            onClick={() => void methods.refresh()}
            className="mt-1 underline"
          >
            Try again
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[10px] border border-dashboard-border bg-dashboard-surface p-5 text-dashboard-text shadow-xl backdrop:bg-black/50"
      >
        <h2 id={`${id}-title`} className="text-base font-semibold">
          Add delivery method
        </h2>

        <p className="mt-2 text-sm text-dashboard-muted">
          Create a method to use for Individual jobs.
        </p>

        <label
          htmlFor={`${id}-name`}
          className="mb-2 mt-5 block text-sm font-medium"
        >
          Method name
        </label>

        <input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={methods.saving}
          maxLength={80}
          placeholder="e.g. USB flash drive"
          className="dashboard-input min-h-11 px-3"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              void save();
            }
          }}
        />

        {methods.saveError && (
          <p role="alert" className="mt-3 text-sm text-dashboard-red">
            {methods.saveError}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={methods.saving}
            onClick={close}
            className="dashboard-btn-secondary"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={methods.saving || name.trim().length < 2}
            onClick={() => void save()}
            className="dashboard-btn-primary"
          >
            {methods.saving ? "Saving…" : "Create method"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
