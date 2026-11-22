"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import toast from "react-hot-toast";

import { povError } from "@/lib/pov/display";
import { povService } from "@/services/pov.service";
import { useAuthStore } from "@/store/auth.store";

import type {
  PovLifecycleAction,
  ProjectDetails,
  ProjectUpdate
} from "@/types/production-api";

export type PovProjectAction = PovLifecycleAction | "edit" | "delete";

interface PovProjectActionModalProps {
  action: PovProjectAction;
  details: ProjectDetails;
  refreshing: boolean;
  onClose: () => void;
  onUpdated: () => Promise<boolean>;
}

const INPUT_CLASS = "dashboard-input min-h-10 w-full px-3 py-2 text-[13px]";

const LABEL_CLASS = "mb-2 block text-[13px] font-medium";

const ACTIONS: Record<
  PovProjectAction,
  {
    title: string;
    description: string;
    confirm: string;
    reasonRequired: boolean;
  }
> = {
  edit: {
    title: "Edit project",
    description: "Update the project contact information and schedule.",
    confirm: "Save changes",
    reasonRequired: false
  },
  pause: {
    title: "Pause project",
    description:
      "Freeze the project countdown. Materials remain editable while paused.",
    confirm: "Pause project",
    reasonRequired: true
  },
  resume: {
    title: "Resume project",
    description:
      "Continue the project countdown. Time spent paused is excluded from the schedule.",
    confirm: "Resume project",
    reasonRequired: false
  },
  extend: {
    title: "Extend project",
    description:
      "Add one extra day to the project schedule. The reason is saved in activity.",
    confirm: "Add one day",
    reasonRequired: true
  },
  finish: {
    title: "Finish project",
    description:
      "Finish this project and lock project information, materials and comments until it is reopened.",
    confirm: "Finish project",
    reasonRequired: false
  },
  reopen: {
    title: "Reopen project",
    description:
      "Unlock the project for changes. It reopens paused; use Resume when you want the countdown to continue.",
    confirm: "Reopen project",
    reasonRequired: true
  },
  delete: {
    title: "Delete project",
    description:
      "Permanently delete this project, its materials, project comments and contact memberships. Login accounts and the linked Customer are kept. Audit history remains saved.",
    confirm: "Delete project",
    reasonRequired: false
  }
};

function textValue(form: FormData, field: string): string {
  const value = form.get(field);

  return typeof value === "string" ? value.trim() : "";
}

function buildProjectUpdate(form: FormData): ProjectUpdate {
  const name = textValue(form, "client_name");
  const phone = textValue(form, "phone");
  const startDate = textValue(form, "start_date");
  const duration = Number(textValue(form, "duration_days"));

  if (!name) {
    throw new Error("Enter the project contact name.");
  }

  if (!/^[0-9+\s-]{8,15}$/.test(phone)) {
    throw new Error("Enter a valid phone number of 8–15 characters.");
  }

  if (!startDate || Number.isNaN(Date.parse(startDate))) {
    throw new Error("Choose a valid start date.");
  }

  if (!Number.isInteger(duration) || duration < 1 || duration > 2_147_483_647) {
    throw new Error("Enter a valid duration in whole days.");
  }

  return {
    client_name: name,
    phone,
    po_invoice_number: textValue(form, "po_invoice_number"),
    start_date: startDate,
    duration_days: duration
  };
}

function actionUnavailable(
  action: PovProjectAction,
  details: ProjectDetails
): string | null {
  const { project, progress } = details;

  if (action === "delete") return null;

  if (action === "reopen") {
    return project.finished ? null : "This project is already open.";
  }

  if (project.finished) {
    return "Reopen this project before making changes.";
  }

  if (action === "pause" && project.paused) {
    return "This project is already paused.";
  }

  if (action === "resume" && !project.paused) {
    return "This project is not paused.";
  }

  if (
    action === "finish" &&
    (progress.total === 0 || progress.remaining !== 0)
  ) {
    return "Add at least one material and mark every material Done before finishing.";
  }

  return null;
}

export default function PovProjectActionModal({
  action,
  details,
  refreshing,
  onClose,
  onUpdated
}: PovProjectActionModalProps) {
  const id = useId();
  const router = useRouter();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const mounted = useRef(false);
  const saveLock = useRef(false);

  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { project, progress } = details;
  const appearance = ACTIONS[action];
  const unavailable = actionUnavailable(action, details);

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

  function close() {
    if (saveLock.current) return;
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const actor = useAuthStore.getState().user;

    if (saveLock.current || refreshing || !actor?.roles.includes("admin")) {
      return;
    }

    setError(null);

    const blockedReason = actionUnavailable(action, details);

    if (blockedReason) {
      setError(blockedReason);
      return;
    }

    const cleanedReason = reason.trim();

    if (
      appearance.reasonRequired &&
      (!cleanedReason || cleanedReason.length > 1000)
    ) {
      setError("Enter a reason of 1–1000 characters.");
      return;
    }

    let update: ProjectUpdate | undefined;

    try {
      if (action === "edit") {
        update = buildProjectUpdate(new FormData(event.currentTarget));
      }
    } catch (failure) {
      setError(povError(failure, "Check the project information."));
      return;
    }

    const actorId = actor.id;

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
        if (action === "delete") {
          await povService.remove(project.id);
        } else if (action === "edit") {
          if (!update) return;

          await povService.update(project.id, update);
        } else {
          await povService.lifecycle(
            project.id,
            action,
            cleanedReason || undefined
          );
        }
      } catch (failure) {
        if (isCurrentAccount()) {
          setError(povError(failure, "Could not complete the project action."));
        }
        return;
      }

      if (!isCurrentAccount()) return;

      const messages: Record<PovProjectAction, string> = {
        edit: "Project updated.",
        pause: "Project paused.",
        resume: "Project resumed.",
        extend: "One day added.",
        finish: "Project finished.",
        reopen: "Project reopened and paused.",
        delete: "Project deleted."
      };

      toast.success(messages[action]);

      if (action === "delete") {
        router.replace("/dashboard/admin/pov");
        return;
      }

      let refreshed = false;

      try {
        refreshed = await onUpdated();
      } catch {
        // The action succeeded; refresh failure is reported separately.
      }

      if (!isCurrentAccount()) return;

      if (!refreshed) {
        toast.error(
          "Change saved, but some project information could not refresh."
        );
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
        ${action === "edit" ? "max-w-2xl" : "max-w-lg"}
      `}
    >
      <header className="flex items-start justify-between gap-4 border-b border-dashboard-border px-5 py-4">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-[15px] font-semibold">
            {appearance.title}
          </h2>

          <p className="mt-2 break-words text-xs text-dashboard-muted">
            {project.client_name}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={close}
          aria-label="Close project action"
          className="rounded-lg p-2 text-dashboard-muted hover:bg-dashboard-hover disabled:opacity-40"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={(event) => void submit(event)}>
        <div className="space-y-5 p-5">
          <p
            id={`${id}-description`}
            className="text-[13px] leading-6 text-dashboard-muted"
          >
            {appearance.description}
          </p>

          {action === "delete" && (
            <div className="rounded-lg bg-dashboard-hover p-3 text-[13px] leading-6">
              This project currently contains <strong>{progress.total}</strong>{" "}
              {progress.total === 1 ? "material" : "materials"}. This action
              cannot be undone.
            </div>
          )}

          {action === "finish" && (
            <p className="rounded-lg bg-dashboard-hover p-3 text-[13px]">
              Completed materials: {progress.digitized} / {progress.total}
            </p>
          )}

          <fieldset
            disabled={saving || refreshing || Boolean(unavailable)}
            className="min-w-0 space-y-4"
          >
            {action === "edit" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-name`} className={LABEL_CLASS}>
                    Project contact name
                  </label>

                  <input
                    id={`${id}-name`}
                    name="client_name"
                    required
                    defaultValue={project.client_name}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor={`${id}-phone`} className={LABEL_CLASS}>
                    Phone
                  </label>

                  <input
                    id={`${id}-phone`}
                    name="phone"
                    type="tel"
                    required
                    maxLength={15}
                    defaultValue={project.phone}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`${id}-reference`} className={LABEL_CLASS}>
                    PO / invoice reference
                  </label>

                  <input
                    id={`${id}-reference`}
                    name="po_invoice_number"
                    defaultValue={project.po_invoice_number ?? ""}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor={`${id}-start`} className={LABEL_CLASS}>
                    Start date
                  </label>

                  <input
                    id={`${id}-start`}
                    name="start_date"
                    type="date"
                    required
                    defaultValue={project.start_date.slice(0, 10)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor={`${id}-duration`} className={LABEL_CLASS}>
                    Duration in days
                  </label>

                  <input
                    id={`${id}-duration`}
                    name="duration_days"
                    type="number"
                    required
                    min={1}
                    max={2_147_483_647}
                    step={1}
                    defaultValue={project.duration_days}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            )}

            {appearance.reasonRequired && (
              <div>
                <label htmlFor={`${id}-reason`} className={LABEL_CLASS}>
                  Reason
                </label>

                <textarea
                  id={`${id}-reason`}
                  required
                  maxLength={1000}
                  rows={3}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Explain why this action is needed…"
                  className={`${INPUT_CLASS} resize-y`}
                />

                <p className="mt-2 text-xs text-dashboard-muted">
                  Your account, the date and this reason are saved in activity.
                </p>
              </div>
            )}
          </fieldset>

          {unavailable && (
            <p className="text-[13px] text-dashboard-amber">{unavailable}</p>
          )}

          {error && (
            <p role="alert" className="text-[13px] text-dashboard-red">
              {error}
            </p>
          )}
        </div>

        <footer className="flex justify-end gap-3 border-t border-dashboard-border px-5 py-4">
          <button
            type="button"
            disabled={saving}
            onClick={close}
            className="dashboard-btn-secondary"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              refreshing ||
              Boolean(unavailable) ||
              (appearance.reasonRequired && !reason.trim())
            }
            className={
              action === "delete"
                ? "dashboard-btn-secondary text-dashboard-red"
                : "dashboard-btn-primary"
            }
          >
            {saving ? "Saving…" : appearance.confirm}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
