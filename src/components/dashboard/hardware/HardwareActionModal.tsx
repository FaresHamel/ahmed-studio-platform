"use client";

import { useId, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

import type { HardwareAsset, HardwareCheckItem } from "@/types/hardware";

import {
  HardwareDialog,
  hardwareInput,
  hardwareLabel
} from "./HardwarePrimitives";

export type HardwareAction =
  | "quick-check"
  | "install"
  | "remove"
  | "archive"
  | "for-parts"
  | "restore";

export interface HardwareActionValues {
  reason: string;
  location: string;
  checklist: HardwareCheckItem[];
}

interface Props {
  asset: HardwareAsset;
  action: HardwareAction;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (values: HardwareActionValues) => Promise<void>;
}

const TITLES: Record<HardwareAction, string> = {
  "quick-check": "Equipment quick-check",
  install: "Install equipment",
  remove: "Remove from system",
  archive: "Archive equipment",
  restore: "Restore equipment",
  "for-parts": "Mark equipment For Parts"
};

export default function HardwareActionModal({
  asset,
  action,
  busy,
  error,
  onClose,
  onSubmit
}: Props) {
  const id = useId();
  const [validation, setValidation] = useState<string | null>(null);

  const [checks, setChecks] = useState([
    {
      id: 1,
      label: "",
      result: ""
    }
  ]);

  const [nextId, setNextId] = useState(2);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setValidation(null);

    const form = new FormData(event.currentTarget);
    const reason = String(form.get("reason") ?? "").trim();
    const location = String(form.get("location") ?? "").trim();

    if (!reason) {
      setValidation("Enter a reason or inspection note.");
      return;
    }

    if (
      action === "quick-check" &&
      checks.some((check) => !check.label.trim() || !check.result)
    ) {
      setValidation("Complete every checklist label and result.");
      return;
    }

    const labels = checks.map((check) => check.label.trim().toLowerCase());

    if (action === "quick-check" && new Set(labels).size !== labels.length) {
      setValidation("Checklist labels must be unique.");
      return;
    }

    await onSubmit({
      reason,
      location,
      checklist: checks.map((check) => ({
        label: check.label.trim(),
        passed: check.result === "pass"
      }))
    });
  }

  return (
    <HardwareDialog title={TITLES[action]} busy={busy} onClose={onClose}>
      <form onSubmit={(event) => void submit(event)} className="space-y-5">
        <p className="text-[13px] text-dashboard-muted">
          {asset.part_name} · {asset.serial_number}
        </p>

        <fieldset disabled={busy} className="space-y-5">
          {action === "quick-check" && (
            <section className="space-y-3">
              <p className="text-[13px] leading-6 text-dashboard-muted">
                Record the checks relevant to this device. All checks must pass
                for the equipment to become Ready.
              </p>

              {checks.map((check, index) => (
                <div
                  key={check.id}
                  className="space-y-3 rounded-lg border border-dashboard-border p-3"
                >
                  <label className="block">
                    <span className={hardwareLabel}>Check {index + 1}</span>

                    <input
                      required
                      maxLength={300}
                      value={check.label}
                      onChange={(event) =>
                        setChecks((previous) =>
                          previous.map((item) =>
                            item.id === check.id
                              ? { ...item, label: event.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Describe the inspection"
                      className={hardwareInput}
                    />
                  </label>

                  <div className="flex items-end gap-3">
                    <label className="min-w-0 flex-1">
                      <span className={hardwareLabel}>Result</span>

                      <select
                        required
                        value={check.result}
                        onChange={(event) =>
                          setChecks((previous) =>
                            previous.map((item) =>
                              item.id === check.id
                                ? { ...item, result: event.target.value }
                                : item
                            )
                          )
                        }
                        className={hardwareInput}
                      >
                        <option value="">Choose result</option>
                        <option value="pass">Pass</option>
                        <option value="fail">Fail</option>
                      </select>
                    </label>

                    <button
                      type="button"
                      disabled={checks.length === 1}
                      onClick={() =>
                        setChecks((previous) =>
                          previous.filter((item) => item.id !== check.id)
                        )
                      }
                      aria-label={`Remove check ${index + 1}`}
                      className="dashboard-btn-secondary text-dashboard-red"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                disabled={checks.length >= 100}
                onClick={() => {
                  setChecks((previous) => [
                    ...previous,
                    { id: nextId, label: "", result: "" }
                  ]);
                  setNextId((previous) => previous + 1);
                }}
                className="dashboard-btn-secondary"
              >
                <Plus size={15} aria-hidden="true" />
                Add check
              </button>
            </section>
          )}

          {action === "install" && (
            <div>
              <label htmlFor={`${id}-location`} className={hardwareLabel}>
                Installation location
              </label>

              <input
                id={`${id}-location`}
                name="location"
                required
                maxLength={300}
                defaultValue={asset.location ?? ""}
                className={hardwareInput}
              />

              <p className="mt-2 text-xs leading-5 text-dashboard-muted">
                Installed time starts counting when you confirm.
              </p>
            </div>
          )}

          <div>
            <label htmlFor={`${id}-reason`} className={hardwareLabel}>
              {action === "quick-check" ? "Inspection notes" : "Reason"}
            </label>

            <textarea
              id={`${id}-reason`}
              name="reason"
              required
              maxLength={2000}
              rows={4}
              className={`${hardwareInput} resize-y`}
            />
          </div>

          {action === "remove" && (
            <p className="text-xs leading-6 text-dashboard-muted">
              The equipment becomes Ready. Accumulated installed hours remain
              saved. Update its location afterward if it has moved.
            </p>
          )}

          {action === "archive" && (
            <p className="text-xs leading-6 text-dashboard-muted">
              Archived equipment remains available for viewing with its history.
              Restore it before making further changes.
            </p>
          )}
          {action === "for-parts" && (
            <p className="text-xs leading-6 text-dashboard-muted">
              This device will be retained as a source of spare parts. It cannot
              be installed through the normal equipment workflow. Its history
              remains saved.
            </p>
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
            disabled={busy}
            className="dashboard-btn-primary"
          >
            {busy ? "Saving…" : "Confirm"}
          </button>
        </footer>
      </form>
    </HardwareDialog>
  );
}
