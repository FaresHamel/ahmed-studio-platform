"use client";

import { useState, type FormEvent } from "react";

import {
  HARDWARE_ROUTINE_OPTIONS,
  routineLabel,
  type HardwareMaintenanceStatus,
  type HardwareRoutine
} from "@/types/hardware-maintenance";

import {
  HardwareDialog,
  hardwareInput,
  hardwareLabel
} from "./HardwarePrimitives";

export type MaintenanceAction =
  | { kind: "configure" }
  | { kind: "template"; routine: HardwareRoutine }
  | { kind: "complete"; routine: HardwareRoutine }
  | { kind: "snooze"; routine: HardwareRoutine };

export interface MaintenanceFormValues {
  enabled: HardwareRoutine[];
  annualStart: string | null;
  notes: string;
  checklist: string[];
  results: Array<{ label: string; passed: boolean }>;
  snoozedUntil: string;
}

interface Props {
  action: MaintenanceAction;
  status: HardwareMaintenanceStatus;
  deviceType: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (values: MaintenanceFormValues) => Promise<void>;
}

export default function HardwareMaintenanceModal({
  action,
  status,
  deviceType,
  busy,
  error,
  onClose,
  onSubmit
}: Props) {
  const [enabled, setEnabled] = useState<HardwareRoutine[]>(
    status.enabled_routines
  );

  const [validation, setValidation] = useState<string | null>(null);

  const routine =
    action.kind === "configure"
      ? undefined
      : status.routines.find((item) => item.routine_type === action.routine);

  const labels = routine?.template?.checklist ?? [];

  const title =
    action.kind === "configure"
      ? "Configure maintenance"
      : action.kind === "template"
      ? "Configure checklist template"
      : action.kind === "complete"
      ? "Record maintenance"
      : "Snooze maintenance reminder";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setValidation(null);

    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();

    try {
      const notes = text("notes");

      if (action.kind !== "template" && !notes) {
        throw new Error("Enter notes or a reason.");
      }

      const checklist = text("checklist")
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);

      if (action.kind === "template") {
        if (checklist.length === 0 || checklist.length > 100) {
          throw new Error("Enter between 1 and 100 checklist items.");
        }

        if (checklist.some((item) => item.length > 300)) {
          throw new Error(
            "Each checklist item must be 300 characters or fewer."
          );
        }

        if (
          new Set(checklist.map((item) => item.toLowerCase())).size !==
          checklist.length
        ) {
          throw new Error("Checklist items must be unique.");
        }
      }

      const results = labels.map((label, index) => {
        const result = text(`result-${index}`);

        if (action.kind === "complete" && !["pass", "fail"].includes(result)) {
          throw new Error("Record a result for every checklist item.");
        }

        return { label, passed: result === "pass" };
      });

      if (action.kind === "complete" && results.length === 0) {
        throw new Error("Configure the checklist template first.");
      }

      const annualStart = text("annual_start") || null;

      if (
        action.kind === "configure" &&
        enabled.includes("annual") &&
        !annualStart
      ) {
        throw new Error("Set an annual maintenance reference date.");
      }

      let snoozedUntil = "";

      if (action.kind === "snooze") {
        const date = new Date(text("snoozed_until"));

        if (Number.isNaN(date.getTime())) {
          throw new Error("Choose a valid snooze expiry.");
        }

        snoozedUntil = date.toISOString();
      }

      await onSubmit({
        enabled,
        annualStart,
        notes,
        checklist,
        results,
        snoozedUntil
      });
    } catch (failure) {
      setValidation(
        failure instanceof Error ? failure.message : "Check the form."
      );
    }
  }

  return (
    <HardwareDialog title={title} busy={busy} onClose={onClose}>
      <form onSubmit={(event) => void submit(event)} className="space-y-5">
        {action.kind !== "configure" && (
          <p className="text-[13px] font-medium">
            {routineLabel(action.routine)}
          </p>
        )}

        <fieldset disabled={busy} className="space-y-4">
          {action.kind === "configure" && (
            <>
              <div className="space-y-3">
                {HARDWARE_ROUTINE_OPTIONS.map((item) => (
                  <label
                    key={item.value}
                    className="flex items-center gap-3 text-[13px]"
                  >
                    <input
                      type="checkbox"
                      checked={enabled.includes(item.value)}
                      onChange={(event) =>
                        setEnabled((previous) =>
                          event.target.checked
                            ? [...previous, item.value]
                            : previous.filter((value) => value !== item.value)
                        )
                      }
                      className="size-4 accent-blue-600"
                    />
                    {item.label}
                  </label>
                ))}
              </div>

              <label className="block">
                <span className={hardwareLabel}>
                  Annual maintenance reference date
                </span>

                <input
                  name="annual_start"
                  type="date"
                  required={enabled.includes("annual")}
                  defaultValue={
                    status.annual_routine_start_at?.slice(0, 10) ?? ""
                  }
                  className={hardwareInput}
                />
              </label>

              <p className="text-xs leading-6 text-dashboard-muted">
                This date is used until the first successful annual routine.
                Enabling a routine preserves existing hour readings.
              </p>
            </>
          )}

          {action.kind === "template" && (
            <>
              <p className="rounded-lg bg-[#F3F6F4] p-3 text-[13px] leading-6 dark:bg-slate-900">
                This template applies to every device with type{" "}
                <strong>{deviceType}</strong> using this routine. Previously
                completed checklists stay unchanged.
              </p>

              <label className="block">
                <span className={hardwareLabel}>
                  Checklist — one item per line
                </span>

                <textarea
                  name="checklist"
                  required
                  rows={7}
                  defaultValue={labels.join("\n")}
                  className={`${hardwareInput} resize-y`}
                />
              </label>
            </>
          )}

          {action.kind === "complete" && (
            <>
              <p className="text-xs leading-6 text-dashboard-muted">
                All items must pass to update the maintenance baseline. A failed
                result remains recorded in history.
              </p>

              {labels.map((label, index) => (
                <label
                  key={`${index}:${label}`}
                  className="block rounded-lg border border-dashboard-border p-3"
                >
                  <span className={hardwareLabel}>{label}</span>

                  <select
                    name={`result-${index}`}
                    required
                    defaultValue=""
                    className={hardwareInput}
                  >
                    <option value="">Choose result</option>
                    <option value="pass">Pass</option>
                    <option value="fail">Fail</option>
                  </select>
                </label>
              ))}
            </>
          )}

          {action.kind === "snooze" && (
            <>
              <label className="block">
                <span className={hardwareLabel}>Snooze until</span>

                <input
                  name="snoozed_until"
                  type="datetime-local"
                  required
                  className={hardwareInput}
                />
              </label>

              <p className="text-xs leading-6 text-dashboard-muted">
                Choose a future time within 30 days. Uses your device’s
                timezone. Snoozing postpones the reminder; it does not complete
                maintenance.
              </p>
            </>
          )}

          {action.kind !== "template" && (
            <label className="block">
              <span className={hardwareLabel}>
                {action.kind === "complete" ? "Maintenance notes" : "Reason"}
              </span>

              <textarea
                name="notes"
                required
                maxLength={action.kind === "complete" ? 4000 : 2000}
                rows={4}
                className={`${hardwareInput} resize-y`}
              />
            </label>
          )}
        </fieldset>

        {(validation || error) && (
          <p role="alert" className="text-[13px] text-dashboard-red">
            {validation || error}
          </p>
        )}

        <footer className="flex justify-end gap-3 border-t border-dashboard-border pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="dashboard-btn-secondary"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              busy || (action.kind === "complete" && labels.length === 0)
            }
            className="dashboard-btn-primary"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </footer>
      </form>
    </HardwareDialog>
  );
}
