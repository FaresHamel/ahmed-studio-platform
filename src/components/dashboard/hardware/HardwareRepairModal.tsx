"use client";

import { useId, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

import {
  HardwareDialog,
  hardwareInput,
  hardwareLabel
} from "./HardwarePrimitives";

export type RepairAction =
  | "report"
  | "start"
  | "record"
  | "schedule"
  | "start-test"
  | "complete-test";

export interface RepairFormValues {
  text: string;
  shop: string;
  repairedAt: string;
  parts: string[];
  cost?: number;
  currency?: string;
  location: string;
  start: string;
  end: string;
  result: "pass" | "fail";
  checklist: Array<{ label: string; passed: boolean }>;
}

interface Props {
  action: RepairAction;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (values: RepairFormValues) => Promise<void>;
}

const TITLES: Record<RepairAction, string> = {
  report: "Report equipment fault",
  start: "Start repair",
  record: "Record completed repair",
  schedule: "Schedule site test",
  "start-test": "Start site test",
  "complete-test": "Complete site test"
};

function toIso(value: string) {
  const date = new Date(value);

  if (!value || Number.isNaN(date.getTime())) {
    throw new Error("Enter a valid date and time.");
  }

  return date.toISOString();
}

export default function HardwareRepairModal({
  action,
  busy,
  error,
  onClose,
  onSubmit
}: Props) {
  const id = useId();
  const [validation, setValidation] = useState<string | null>(null);

  const [checks, setChecks] = useState([{ label: "", result: "" }]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setValidation(null);

    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();

    try {
      const costText = text("cost");
      const cost = costText === "" ? undefined : Number(costText);
      const currency = text("currency").toUpperCase();

      if (cost !== undefined && (!Number.isFinite(cost) || cost < 0)) {
        throw new Error("Enter a valid non-negative repair cost.");
      }

      if (cost !== undefined && !/^[A-Z]{3}$/.test(currency)) {
        throw new Error("Enter a three-letter currency code.");
      }

      if (
        action === "complete-test" &&
        checks.some((check) => !check.label.trim() || !check.result)
      ) {
        throw new Error("Complete every checklist label and result.");
      }

      const labels = checks.map((check) => check.label.trim().toLowerCase());

      if (
        action === "complete-test" &&
        new Set(labels).size !== labels.length
      ) {
        throw new Error("Checklist labels must be unique.");
      }

      const result = text("result") === "fail" ? "fail" : "pass";

      if (
        action === "complete-test" &&
        result === "pass" &&
        checks.some((check) => check.result !== "pass")
      ) {
        throw new Error("Every check must pass for a passing result.");
      }

      const start = action === "schedule" ? toIso(text("start")) : "";

      const end = action === "schedule" ? toIso(text("end")) : "";

      if (action === "schedule" && Date.parse(end) <= Date.parse(start)) {
        throw new Error("Test end must follow test start.");
      }

      await onSubmit({
        text: text("text"),
        shop: text("shop"),
        repairedAt: action === "record" ? toIso(text("repaired_at")) : "",
        parts: text("parts")
          .split("\n")
          .map((part) => part.trim())
          .filter(Boolean),
        cost,
        currency: currency || undefined,
        location: text("location"),
        start,
        end,
        result,
        checklist: checks.map((check) => ({
          label: check.label.trim(),
          passed: check.result === "pass"
        }))
      });
    } catch (failure) {
      setValidation(
        failure instanceof Error ? failure.message : "Check the form."
      );
    }
  }

  return (
    <HardwareDialog title={TITLES[action]} busy={busy} onClose={onClose}>
      <form onSubmit={(event) => void submit(event)} className="space-y-5">
        <fieldset disabled={busy} className="space-y-4">
          {action === "record" && (
            <>
              <label className="block">
                <span className={hardwareLabel}>
                  Repair shop / internal workshop
                </span>
                <input
                  name="shop"
                  required
                  maxLength={300}
                  className={hardwareInput}
                />
              </label>

              <label className="block">
                <span className={hardwareLabel}>
                  Actual repair completion date and time
                </span>

                <input
                  name="repaired_at"
                  type="datetime-local"
                  step={1}
                  required
                  className={hardwareInput}
                />

                <p className="mt-2 text-xs leading-5 text-dashboard-muted">
                  Enter when the repair actually finished, after it started and
                  before now. Use your device’s local time.
                </p>
              </label>

              <label className="block">
                <span className={hardwareLabel}>Parts used — one per line</span>
                <textarea
                  name="parts"
                  rows={3}
                  className={`${hardwareInput} resize-y`}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className={hardwareLabel}>Cost — optional</span>
                  <input
                    name="cost"
                    type="number"
                    min={0}
                    max={9999999999.99}
                    step="0.01"
                    className={hardwareInput}
                  />
                </label>

                <label>
                  <span className={hardwareLabel}>Currency</span>
                  <input
                    name="currency"
                    maxLength={3}
                    placeholder="AED"
                    className={`${hardwareInput} uppercase`}
                  />
                </label>
              </div>

              <p className="text-xs leading-5 text-dashboard-muted">
                Your account is saved as the person recording this repair.
              </p>
            </>
          )}

          {action === "schedule" && (
            <>
              <label className="block">
                <span className={hardwareLabel}>Test location</span>
                <input
                  name="location"
                  required
                  maxLength={300}
                  className={hardwareInput}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className={hardwareLabel}>Test start</span>
                  <input
                    name="start"
                    type="datetime-local"
                    step={1}
                    required
                    className={hardwareInput}
                  />
                </label>

                <label>
                  <span className={hardwareLabel}>Test end</span>
                  <input
                    name="end"
                    type="datetime-local"
                    step={1}
                    required
                    className={hardwareInput}
                  />
                </label>
              </div>
            </>
          )}

          {action === "start-test" && (
            <p className="text-[13px] leading-6 text-dashboard-muted">
              Confirm that the equipment is at its test location and the
              observation period is starting.
            </p>
          )}

          {action === "complete-test" && (
            <>
              <label className="block">
                <span className={hardwareLabel}>Overall result</span>
                <select name="result" className={hardwareInput}>
                  <option value="pass">Pass</option>
                  <option value="fail">Fail</option>
                </select>
              </label>

              {checks.map((check, index) => (
                <div
                  key={index}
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
                          previous.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, label: event.target.value }
                              : item
                          )
                        )
                      }
                      className={hardwareInput}
                    />
                  </label>

                  <label className="block">
                    <span className={hardwareLabel}>Check result</span>
                    <select
                      required
                      value={check.result}
                      onChange={(event) =>
                        setChecks((previous) =>
                          previous.map((item, itemIndex) =>
                            itemIndex === index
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

                  {checks.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setChecks((previous) =>
                          previous.filter((_, itemIndex) => itemIndex !== index)
                        )
                      }
                      className="text-xs text-dashboard-red"
                    >
                      Remove check
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                disabled={checks.length >= 100}
                onClick={() =>
                  setChecks((previous) => [
                    ...previous,
                    { label: "", result: "" }
                  ])
                }
                className="dashboard-btn-secondary"
              >
                <Plus size={15} aria-hidden="true" />
                Add check
              </button>

              <p className="text-xs leading-6 text-dashboard-muted">
                A passing result requires the scheduled test period to finish. A
                failed test can stop early.
              </p>
            </>
          )}

          {["report", "start", "record", "complete-test"].includes(action) && (
            <div>
              <label htmlFor={`${id}-text`} className={hardwareLabel}>
                {action === "report"
                  ? "Fault description"
                  : action === "start"
                  ? "Repair start notes"
                  : action === "record"
                  ? "Repair performed"
                  : "Test notes"}
              </label>

              <textarea
                id={`${id}-text`}
                name="text"
                required
                rows={4}
                maxLength={action === "start" ? 2000 : 4000}
                className={`${hardwareInput} resize-y`}
              />
            </div>
          )}

          {["record", "schedule"].includes(action) && (
            <p className="text-xs text-dashboard-muted">
              Dates and times use your device’s timezone.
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
