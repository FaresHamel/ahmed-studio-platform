"use client";

import { useId, useState, type FormEvent } from "react";
import { History, MessageSquare } from "lucide-react";

import type { HardwareActivityResponse } from "@/types/hardware";

import { hardwareDate, hardwareStatus } from "@/lib/hardware/hardware-display";

import { hardwareInput, hardwareLabel } from "./HardwarePrimitives";

interface Props {
  activity?: HardwareActivityResponse;
  error?: string;
  disabled: boolean;
  readOnly: boolean;
  onComment: (text: string) => Promise<boolean>;
}

const ACTIONS: Record<string, { title: string; color: string }> = {
  create: {
    title: "Equipment created",
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  update: {
    title: "Equipment information updated",
    color: "bg-dashboard-purple-soft text-dashboard-purple"
  },
  quick_check: {
    title: "Quick-check completed",
    color: "bg-dashboard-amber-soft text-dashboard-amber"
  },
  install: {
    title: "Equipment installed",
    color: "bg-dashboard-green-soft text-dashboard-green"
  },
  remove_from_system: {
    title: "Equipment removed from system",
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  archive: {
    title: "Equipment archived",
    color: "bg-dashboard-orange-soft text-dashboard-orange"
  },
  restore: {
    title: "Equipment restored",
    color: "bg-dashboard-green-soft text-dashboard-green"
  },
  comment: {
    title: "Comment added",
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  fault_reported: {
    title: "Equipment fault reported",
    color: "bg-dashboard-red-soft text-dashboard-red"
  },
  repair_started: {
    title: "Repair started",
    color: "bg-dashboard-orange-soft text-dashboard-orange"
  },
  repair_recorded: {
    title: "Repair completed — awaiting test",
    color: "bg-dashboard-purple-soft text-dashboard-purple"
  },
  site_test_scheduled: {
    title: "Site test scheduled",
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  site_test_started: {
    title: "Site test started",
    color: "bg-dashboard-amber-soft text-dashboard-amber"
  },
  site_test_completed: {
    title: "Site test completed",
    color: "bg-dashboard-green-soft text-dashboard-green"
  },
  maintenance_configured: {
    title: "Maintenance routines configured",
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  maintenance_completed: {
    title: "Maintenance recorded",
    color: "bg-dashboard-purple-soft text-dashboard-purple"
  },
  maintenance_snoozed: {
    title: "Maintenance reminder snoozed",
    color: "bg-dashboard-amber-soft text-dashboard-amber"
  },
  marked_for_parts: {
    title: "Equipment marked For Parts",
    color: "bg-dashboard-orange-soft text-dashboard-orange"
  }
};

type FieldKind =
  | "text"
  | "status"
  | "hours"
  | "date"
  | "date-only"
  | "months"
  | "list";

interface ChangeField {
  key: string;
  label: string;
  kind: FieldKind;
}

const FIELDS: ChangeField[] = [
  { key: "part_name", label: "Equipment name", kind: "text" },
  { key: "part_number", label: "Model / part number", kind: "text" },
  { key: "serial_number", label: "Serial number", kind: "text" },
  { key: "device_type", label: "Device type", kind: "text" },
  { key: "device_kind", label: "Device subtype", kind: "text" },
  { key: "manufacturer", label: "Manufacturer", kind: "text" },
  { key: "status", label: "Status", kind: "status" },
  { key: "location", label: "Location", kind: "text" },
  { key: "condition", label: "Condition", kind: "text" },
  { key: "barcode", label: "Barcode", kind: "text" },
  { key: "supported_formats", label: "Supported formats", kind: "list" },
  { key: "warranty_months", label: "Warranty duration", kind: "months" },
  { key: "warranty_start", label: "Warranty start", kind: "date-only" },
  { key: "note", label: "Notes", kind: "text" },
  {
    key: "operation_hours_base",
    label: "Saved operation hours",
    kind: "hours"
  },
  {
    key: "in_system_since",
    label: "Active installation start",
    kind: "date"
  },
  { key: "archived_at", label: "Archived at", kind: "date" },
  { key: "archive_reason", label: "Archive reason", kind: "text" },
  {
    key: "enabled_routines",
    label: "Enabled maintenance routines",
    kind: "list"
  },
  {
    key: "annual_routine_start_at",
    label: "Annual maintenance reference date",
    kind: "date-only"
  },
  {
    key: "last_routine_hours",
    label: "Last successful head routine",
    kind: "hours"
  },
  {
    key: "last_routine_1000_hours",
    label: "Last successful tape-path routine",
    kind: "hours"
  },
  {
    key: "annual_last_routine_at",
    label: "Last successful annual routine",
    kind: "date-only"
  },
  {
    key: "snoozed_until",
    label: "Reminder snoozed until",
    kind: "date"
  }
];

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function isEmpty(value: unknown) {
  return value === null || value === undefined || value === "";
}

function formatValue(field: ChangeField, value: unknown): string {
  if (isEmpty(value)) {
    if (field.key === "in_system_since") {
      return "No active installation";
    }

    if (field.key === "archived_at") {
      return "Not archived";
    }

    return "Not recorded";
  }

  if (field.kind === "hours") {
    const number = Number(value);

    return Number.isFinite(number)
      ? `${new Intl.NumberFormat("en-GB", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }).format(number)} h`
      : "Not recorded";
  }

  if (field.kind === "status" && typeof value === "string") {
    return hardwareStatus(value).label;
  }

  if (
    (field.kind === "date" || field.kind === "date-only") &&
    typeof value === "string"
  ) {
    return hardwareDate(value, field.kind === "date-only");
  }

  if (field.kind === "months") {
    return `${value} months`;
  }

  if (field.kind === "list" && Array.isArray(value)) {
    return (
      value
        .filter((item): item is string => typeof item === "string")
        .join(", ") || "None"
    );
  }

  if (field.key === "condition") {
    if (value === "new") return "New";
    if (value === "used") return "Used";
  }

  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "Not recorded";
}

function changed(field: ChangeField, before: unknown, after: unknown) {
  if (isEmpty(before) && isEmpty(after)) return false;

  // Avoid showing hour changes that round to the same displayed value.
  if (field.kind === "hours") {
    return formatValue(field, before) !== formatValue(field, after);
  }

  return JSON.stringify(before) !== JSON.stringify(after);
}

function actionExplanation(action: string) {
  switch (action) {
    case "fault_reported":
      return "The device was marked Damaged. Any active installed-time counter was stopped and its hours were saved.";

    case "install":
      return "The device was installed. Its installed-time counter started.";

    case "remove_from_system":
      return "The device was removed from the system. Its counter stopped and the accumulated hours were saved.";

    default:
      return null;
  }
}

export default function HardwareActivity({
  activity,
  error,
  disabled,
  readOnly,
  onComment
}: Props) {
  const id = useId();
  const [text, setText] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (disabled || readOnly || !text.trim()) return;

    if (await onComment(text.trim())) {
      setText("");
    }
  }

  return (
    <div className="space-y-5">
      {!readOnly && (
        <form
          onSubmit={(event) => void submit(event)}
          className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5"
        >
          <label htmlFor={id} className={hardwareLabel}>
            Add a device comment
          </label>

          <textarea
            id={id}
            required
            maxLength={4000}
            rows={3}
            disabled={disabled}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={`${hardwareInput} resize-y`}
            placeholder="Describe the condition, observation, or handoff…"
          />

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={disabled || !text.trim()}
              className="dashboard-btn-primary"
            >
              Add comment
            </button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="text-[13px] text-dashboard-red">
          {error}
        </p>
      )}

      {activity?.data.length === 0 && (
        <p className="py-6 text-[13px] text-dashboard-muted">
          No activity recorded.
        </p>
      )}

      {activity?.data.map((event) => {
        const before = record(event.old_value);
        const after = record(event.new_value);

        const isComment = event.action === "comment";
        const hasBefore = event.old_value != null;

        const Icon = isComment ? MessageSquare : History;

        const appearance = ACTIONS[event.action] ?? {
          title: "Equipment updated",
          color: "bg-dashboard-hover text-dashboard-muted"
        };

        const description = isComment ? after.text : after.reason;
        const explanation = actionExplanation(event.action);

        const changedFields = FIELDS.filter((field) =>
          hasBefore
            ? changed(field, before[field.key], after[field.key])
            : !isEmpty(after[field.key])
        );

        const checklist = Array.isArray(after.checklist) ? after.checklist : [];

        const failed = after.result === "fail";

        return (
          <article
            key={event.id}
            className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5"
          >
            <header className="flex items-start justify-between gap-4">
              <span
                aria-hidden="true"
                className={`
                  flex size-10 shrink-0 items-center justify-center
                  rounded-full ${appearance.color}
                `}
              >
                <Icon size={17} />
              </span>

              <time
                dateTime={event.at}
                className="text-right text-xs leading-5 text-dashboard-muted"
              >
                {hardwareDate(event.at)}
              </time>
            </header>

            <h3 className="mt-4 text-[15px] font-semibold">
              {appearance.title}
            </h3>

            {explanation && (
              <p className="mt-2 text-[13px] leading-6 text-dashboard-muted">
                {explanation}
              </p>
            )}

            {typeof description === "string" && description.trim() && (
              <div className="mt-3 rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900">
                {!isComment && (
                  <p className="mb-1 text-xs font-medium text-dashboard-muted">
                    Reason / notes
                  </p>
                )}

                <p className="whitespace-pre-wrap break-words text-[13px] leading-6">
                  {description}
                </p>
              </div>
            )}

            {typeof after.result === "string" && (
              <p
                className={`
                  mt-3 text-[13px] font-medium
                  ${failed ? "text-dashboard-red" : "text-dashboard-green"}
                `}
              >
                Result: {failed ? "Failed" : "Passed"}
              </p>
            )}

            {checklist.length > 0 && (
              <ul className="mt-3 space-y-2 rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900">
                {checklist.map((value, index) => {
                  const item = record(value);

                  return (
                    <li
                      key={index}
                      className="flex items-start justify-between gap-4 text-[13px]"
                    >
                      <span className="min-w-0 break-words">
                        {typeof item.label === "string" ? item.label : "Check"}
                      </span>

                      <span
                        className={`
                          shrink-0 font-medium
                          ${
                            item.passed === true
                              ? "text-dashboard-green"
                              : "text-dashboard-red"
                          }
                        `}
                      >
                        {item.passed === true ? "Pass" : "Fail"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            {!isComment && changedFields.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-xs font-medium text-dashboard-blue">
                  {hasBefore ? "View what changed" : "View saved information"}
                </summary>

                <div className="mt-3 overflow-hidden rounded-lg border border-dashboard-border">
                  {hasBefore && (
                    <div
                      aria-hidden="true"
                      className="
                        hidden grid-cols-[1fr_1fr_1fr] gap-4
                        bg-[#F3F6F4] px-4 py-3 text-xs
                        font-medium text-dashboard-muted
                        sm:grid dark:bg-slate-900
                      "
                    >
                      <span>Field</span>
                      <span>Before action</span>
                      <span>After action</span>
                    </div>
                  )}

                  <dl className="divide-y divide-dashboard-border">
                    {changedFields.map((field) => (
                      <div
                        key={field.key}
                        className={`
                          grid gap-3 px-4 py-4
                          ${
                            hasBefore
                              ? "sm:grid-cols-[1fr_1fr_1fr] sm:gap-4"
                              : "sm:grid-cols-[1fr_2fr]"
                          }
                        `}
                      >
                        <dt className="text-[13px] font-medium">
                          {field.label}
                        </dt>

                        {hasBefore && (
                          <dd className="min-w-0">
                            <span className="mb-1 block text-[11px] text-dashboard-muted sm:sr-only">
                              Before action
                            </span>

                            <span className="block whitespace-pre-wrap break-words text-[13px] leading-6 text-dashboard-muted">
                              {formatValue(field, before[field.key])}
                            </span>
                          </dd>
                        )}

                        <dd className="min-w-0">
                          <span className="mb-1 block text-[11px] text-dashboard-muted sm:sr-only">
                            {hasBefore ? "After action" : "Saved value"}
                          </span>

                          <span className="block whitespace-pre-wrap break-words text-[13px] leading-6">
                            {formatValue(field, after[field.key])}
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {changedFields.some(
                  (field) => field.key === "in_system_since"
                ) && (
                  <p className="mt-2 text-xs leading-5 text-dashboard-muted">
                    “No active installation” means the installed-time counter is
                    stopped. Previous installation dates remain in history.
                  </p>
                )}
              </details>
            )}

            <footer className="mt-5 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="
                  flex size-8 shrink-0 items-center justify-center
                  rounded-full bg-dashboard-hover text-xs font-semibold
                "
              >
                {event.author_name.charAt(0).toUpperCase()}
              </span>

              <p className="break-words text-[13px] font-medium">
                {event.author_name}
              </p>
            </footer>
          </article>
        );
      })}

      {activity?.has_more && (
        <p className="text-xs text-dashboard-muted">
          Showing the latest 100 events. Earlier activity remains saved.
        </p>
      )}
    </div>
  );
}
