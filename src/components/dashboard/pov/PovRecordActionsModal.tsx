"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import {
  ArrowLeft,
  ArrowRightLeft,
  Eye,
  Pencil,
  Trash2,
  X
} from "lucide-react";

import toast from "react-hot-toast";
import PovMaterialDetails from "./PovMaterialDetails";
import { povError } from "@/lib/pov/display";
import { povService } from "@/services/pov.service";
import { useAuthStore } from "@/store/auth.store";

import type {
  PovRecord,
  RecordInput,
  RecordStatus,
  TapeMediaType
} from "@/types/production-api";

interface PovRecordActionsModalProps {
  record: PovRecord;
  finished: boolean;
  onClose: () => void;
  onSaved: () => Promise<boolean>;
}

type Action = "menu" | "details" | "edit" | "status" | "delete";

const TITLES: Record<Action, string> = {
  menu: "Material actions",
  details: "Material details",
  edit: "Edit material",
  status: "Change material status",
  delete: "Delete material"
};

const INPUT_CLASS = "dashboard-input min-h-10 w-full px-3 py-2 text-[13px]";

const LABEL_CLASS = "mb-2 block text-[13px] font-medium";


const MEDIA_TYPES: Array<{
  value: TapeMediaType;
  label: string;
}> = [
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "photo", label: "Photo" },
  { value: "document", label: "Document" }
];

const STATUS_OPTIONS: Array<{
  value: RecordStatus;
  label: string;
}> = [
  { value: "on_shelf", label: "On shelf" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" }
];

const TEXT_FIELDS = [
  { name: "label", label: "Label / title" },
  { name: "internal_ref", label: "Internal reference" },
  { name: "color_system", label: "Color system" },
  { name: "frame_rate", label: "Frame rate" },
  { name: "resolution", label: "Resolution" },
  { name: "aspect_ratio", label: "Aspect ratio" }
] as const;

const NUMBER_FIELDS = [
  { name: "capacity", label: "Capacity", step: "1" },
  { name: "duration", label: "Duration · minutes", step: "1" },
  { name: "file_size", label: "File size · GB", step: "any" }
] as const;

const CHECKBOX_FIELDS = [
  { name: "trim", label: "Trim" },
  { name: "restoration", label: "Restoration" },
  { name: "master_file", label: "Master file" },
  { name: "access_copy", label: "Access copy" }
] as const;

function readText(form: FormData, field: string): string {
  const value = form.get(field);

  return typeof value === "string" ? value.trim() : "";
}

function readNumber(
  form: FormData,
  field: string,
  label: string,
  integer: boolean
): number | undefined {
  const raw = readText(form, field);

  if (!raw) return undefined;

  const value = Number(raw);

  if (
    !Number.isFinite(value) ||
    value < 0 ||
    (integer && (!Number.isInteger(value) || value > 2_147_483_647))
  ) {
    throw new Error(
      integer
        ? `${label} must be a supported whole number of zero or more.`
        : `${label} must be a number of zero or more.`
    );
  }

  return value;
}

function buildUpdate(form: FormData): Partial<RecordInput> {
  const tapeCode = readText(form, "tape_code");
  const format = readText(form, "format");

  const mediaType = MEDIA_TYPES.find(
    (item) => item.value === readText(form, "media_type")
  )?.value;

  if (!tapeCode || !/^\S+(?: \S+)*$/.test(tapeCode)) {
    throw new Error("Enter a Material ID without repeated spaces.");
  }

  if (!format) {
    throw new Error("Enter the material format.");
  }

  if (!mediaType) {
    throw new Error("Select a media type.");
  }

  const body: Partial<RecordInput> = {
    tape_code: tapeCode,
    media_type: mediaType,
    format,
    note: readText(form, "note"),
    photo_url: readText(form, "photo_url")
  };

  for (const field of TEXT_FIELDS) {
    body[field.name] = readText(form, field.name);
  }

  for (const field of NUMBER_FIELDS) {
    const value = readNumber(form, field.name, field.label, field.step === "1");

    if (value !== undefined) {
      body[field.name] = value;
    }
  }

  for (const field of CHECKBOX_FIELDS) {
    body[field.name] = form.get(field.name) === "on";
  }

  return body;
}

export default function PovRecordActionsModal({
  record,
  finished,
  onClose,
  onSaved
}: PovRecordActionsModalProps) {
  const id = useId();

  const [action, setAction] = useState<Action>("menu");
  const [status, setStatus] = useState<RecordStatus>(record.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const mounted = useRef(false);
  const saveLock = useRef(false);

  const materialCode = record.tape_code || record.barcode || record.record_no;

  useEffect(() => {
    mounted.current = true;

    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      mounted.current = false;
      dialog?.close();
    };
  }, []);

  useEffect(() => {
    if (action === "menu") return;

    dialogRef.current
      ?.querySelector<HTMLElement>("[data-action-focus]")
      ?.focus();
  }, [action]);

  function close() {
    if (saveLock.current) return;
    onClose();
  }

  function chooseAction(next: Action) {
    if (saveLock.current) return;

    setError(null);
    setAction(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const actor = useAuthStore.getState().user;

    if (
      saveLock.current ||
      finished ||
      action === "menu" ||
      action === "details" ||
      !actor?.roles.includes("admin")
    ) {
      return;
    }

    setError(null);

    let update: Partial<RecordInput> | undefined;

    try {
      if (action === "edit") {
        update = buildUpdate(new FormData(event.currentTarget));
      }

      if (action === "status" && status === record.status) {
        throw new Error("Choose a different status.");
      }
    } catch (failure) {
      setError(povError(failure, "Check the material information."));
      return;
    }

    const actorId = actor.id;
    const requestedAction = action;

    function isCurrentAccount() {
      const current = useAuthStore.getState().user;

      return (
        mounted.current &&
        current?.id === actorId &&
        Boolean(current?.roles.includes("admin"))
      );
    }

    saveLock.current = true;
    setSaving(true);

    try {
      try {
        if (requestedAction === "edit" && update) {
          await povService.updateRecord(record.id, update);
        } else if (requestedAction === "status") {
          await povService.setRecordStatus(record.id, status);
        } else if (requestedAction === "delete") {
          await povService.removeRecord(record.id);
        }
      } catch (failure) {
        if (isCurrentAccount()) {
          setError(povError(failure, "Could not save the material change."));
        }
        return;
      }

      if (!isCurrentAccount()) return;

      const successMessage =
        requestedAction === "delete"
          ? "Material deleted."
          : requestedAction === "status"
          ? "Material status updated."
          : "Material updated.";

      toast.success(successMessage);

      let refreshed = false;

      try {
        refreshed = await onSaved();
      } catch {
        // The mutation succeeded; refresh errors are handled separately.
      }

      if (!isCurrentAccount()) return;

      if (!refreshed) {
        toast.error("Change saved, but some information could not refresh.");
      }

      onClose();
    } finally {
      saveLock.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className={`
        m-auto max-h-[90dvh] w-[calc(100%-2rem)]
        overflow-y-auto rounded-xl border border-dashboard-border
        bg-dashboard-surface p-0 text-dashboard-text shadow-xl
        backdrop:bg-black/45
       ${action === "edit" || action === "details" ? "max-w-3xl" : "max-w-md"}
      `}
    >
      <header className="flex items-start justify-between gap-4 border-b border-dashboard-border px-5 py-4">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-[15px] font-semibold">
            {TITLES[action]}
          </h2>

          <p
            id={`${id}-description`}
            className="mt-2 break-words text-xs text-dashboard-muted"
          >
            {materialCode} · {record.record_no}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={close}
          aria-label="Close material actions"
          className="rounded-lg p-2 text-dashboard-muted hover:bg-dashboard-hover disabled:opacity-40"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={(event) => void submit(event)}>
        <fieldset
          disabled={
            saving || (finished && action !== "menu" && action !== "details")
          }
          className="min-w-0 space-y-5 p-5"
        >
          {action === "menu" && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => chooseAction("details")}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[13px] hover:bg-dashboard-hover"
              >
                <Eye
                  size={15}
                  aria-hidden="true"
                  className="text-dashboard-blue"
                />
                View details
              </button>

              {!finished && (
                <>
                  <button
                    type="button"
                    onClick={() => chooseAction("edit")}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[13px] hover:bg-dashboard-hover"
                  >
                    <Pencil
                      size={15}
                      aria-hidden="true"
                      className="text-dashboard-blue"
                    />
                    Edit material
                  </button>

                  <button
                    type="button"
                    onClick={() => chooseAction("status")}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[13px] hover:bg-dashboard-hover"
                  >
                    <ArrowRightLeft
                      size={15}
                      aria-hidden="true"
                      className="text-dashboard-purple"
                    />
                    Change status
                  </button>

                  <button
                    type="button"
                    onClick={() => chooseAction("delete")}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[13px] text-dashboard-red hover:bg-dashboard-hover"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete material
                  </button>
                </>
              )}
            </div>
          )}

          {action === "edit" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-code`} className={LABEL_CLASS}>
                    Material ID
                  </label>

                  <input
                    data-action-focus
                    id={`${id}-code`}
                    name="tape_code"
                    required
                    defaultValue={record.tape_code || record.barcode}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor={`${id}-media`} className={LABEL_CLASS}>
                    Media type
                  </label>

                  <select
                    id={`${id}-media`}
                    name="media_type"
                    required
                    defaultValue={record.media_type || ""}
                    className={`${INPUT_CLASS} pr-8`}
                  >
                    <option value="" disabled>
                      Select media type
                    </option>

                    {MEDIA_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`${id}-format`} className={LABEL_CLASS}>
                    Format
                  </label>

                  <input
                    id={`${id}-format`}
                    name="format"
                    required
                    defaultValue={record.format}
                    className={INPUT_CLASS}
                  />
                </div>

                {TEXT_FIELDS.map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={`${id}-${field.name}`}
                      className={LABEL_CLASS}
                    >
                      {field.label}
                    </label>

                    <input
                      id={`${id}-${field.name}`}
                      name={field.name}
                      defaultValue={record[field.name] ?? ""}
                      className={INPUT_CLASS}
                    />
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {NUMBER_FIELDS.map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={`${id}-${field.name}`}
                      className={LABEL_CLASS}
                    >
                      {field.label}
                    </label>

                    <input
                      id={`${id}-${field.name}`}
                      name={field.name}
                      type="number"
                      min={0}
                      max={field.step === "1" ? 2_147_483_647 : undefined}
                      step={field.step}
                      defaultValue={record[field.name] ?? ""}
                      className={INPUT_CLASS}
                    />
                  </div>
                ))}
              </div>

              <p className="text-xs leading-5 text-dashboard-muted">
                Empty numeric fields keep their existing values.
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                {CHECKBOX_FIELDS.map((field) => (
                  <label
                    key={field.name}
                    className="flex items-center gap-2 text-[13px]"
                  >
                    <input
                      type="checkbox"
                      name={field.name}
                      defaultChecked={record[field.name]}
                      className="size-4 accent-blue-600"
                    />
                    {field.label}
                  </label>
                ))}
              </div>

              <div>
                <label htmlFor={`${id}-photo`} className={LABEL_CLASS}>
                  Reference image URL
                </label>

                <input
                  id={`${id}-photo`}
                  name="photo_url"
                  type="url"
                  defaultValue={record.photo_url ?? ""}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={`${id}-note`} className={LABEL_CLASS}>
                  Notes
                </label>

                <textarea
                  id={`${id}-note`}
                  name="note"
                  rows={3}
                  defaultValue={record.note ?? ""}
                  className={`${INPUT_CLASS} resize-y`}
                />
              </div>
            </>
          )}
          {action === "details" && (
            <div data-action-focus tabIndex={-1}>
              <PovMaterialDetails record={record} />
            </div>
          )}
          {action === "status" && (
            <div>
              <label htmlFor={`${id}-status`} className={LABEL_CLASS}>
                Material status
              </label>

              <select
                data-action-focus
                id={`${id}-status`}
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as RecordStatus)
                }
                className={`${INPUT_CLASS} pr-8`}
              >
                {STATUS_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>

              <p className="mt-3 text-xs leading-5 text-dashboard-muted">
                Done materials count toward project completion.
              </p>
            </div>
          )}

          {action === "delete" && (
            <div
              data-action-focus
              tabIndex={-1}
              className="rounded-lg bg-dashboard-hover p-4"
            >
              <p className="text-[13px] leading-6">
                Delete material{" "}
                <strong className="break-words">{materialCode}</strong> from
                this project?
              </p>

              <p className="mt-2 text-xs leading-5 text-dashboard-muted">
                This cannot be undone. The deletion audit remains saved.
              </p>
            </div>
          )}
        </fieldset>

        {finished && (
          <p className="px-5 pb-4 text-[13px] text-dashboard-muted">
            This project is finished. Reopen it to change materials.
          </p>
        )}

        {error && (
          <p role="alert" className="px-5 pb-4 text-[13px] text-dashboard-red">
            {error}
          </p>
        )}

        {action !== "menu" && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashboard-border px-5 py-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => chooseAction("menu")}
              className="dashboard-btn-secondary"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back
            </button>

            <div className="flex gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={close}
                className="dashboard-btn-secondary"
              >
                {action === "details" ? "Close" : "Cancel"}
              </button>

              {action !== "details" && (
                <button
                  type="submit"
                  disabled={
                    saving ||
                    finished ||
                    (action === "status" && status === record.status)
                  }
                  className={
                    action === "delete"
                      ? "dashboard-btn-secondary text-dashboard-red"
                      : "dashboard-btn-primary"
                  }
                >
                  {saving
                    ? "Saving…"
                    : action === "delete"
                    ? "Delete material"
                    : "Save changes"}
                </button>
              )}
            </div>
          </footer>
        )}
      </form>
    </dialog>
  );
}
