"use client";

import { useId, useRef, useState, type FormEvent } from "react";

import {
  Activity,
  Check,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  type LucideIcon
} from "lucide-react";

import {
  safeTaskUrl,
  taskDate,
  taskInput,
  taskLabel,
  TaskSection
} from "./TaskPrimitives";

import type {
  TaskActivity as TaskActivityEntry,
  TaskActivityResponse
} from "@/types/tasks";

interface TaskActivityProps {
  activity: TaskActivityResponse;
  disabled: boolean;
  onComment: (text: string) => Promise<boolean>;
}

interface ActionAppearance {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

const FIELD_CLASS = "rounded-lg bg-[#F6F8FA] p-3 dark:bg-slate-900/70";

const ACTIONS: Record<string, ActionAppearance> = {
  create: {
    title: "Assignment created",
    description: "The assignment and its checklist were registered.",
    icon: Plus,
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  update: {
    title: "Assignment updated",
    description: "Assignment information or responsibility changed.",
    icon: Pencil,
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  start: {
    title: "Work started",
    description: "The assignment moved to In progress.",
    icon: Play,
    color: "bg-dashboard-purple-soft text-dashboard-purple"
  },
  "item:create": {
    title: "Checklist item added",
    description: "A new instruction was added to the checklist.",
    icon: Plus,
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  "item:update": {
    title: "Checklist item updated",
    description: "Checklist instructions or reference information changed.",
    icon: Pencil,
    color: "bg-dashboard-blue-soft text-dashboard-blue"
  },
  "item:complete": {
    title: "Checklist item completed",
    description: "An item was marked completed.",
    icon: Check,
    color: "bg-dashboard-green-soft text-dashboard-green"
  },
  "item:reopen": {
    title: "Checklist item reopened",
    description: "An item was returned to Not completed.",
    icon: RotateCcw,
    color: "bg-dashboard-amber-soft text-dashboard-amber"
  },
  "item:proof": {
    title: "Proof image updated",
    description: "The proof image information changed.",
    icon: Pencil,
    color: "bg-dashboard-purple-soft text-dashboard-purple"
  },
  "item:delete": {
    title: "Checklist item deleted",
    description: "An item was removed from the checklist.",
    icon: Trash2,
    color: "bg-dashboard-red-soft text-dashboard-red"
  },
  comment: {
    title: "Comment added",
    description: "",
    icon: MessageSquare,
    color: "bg-dashboard-purple-soft text-dashboard-purple"
  }
};

function asObject(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function displayStatus(value: string): string {
  const labels: Record<string, string> = {
    open: "Open",
    in_progress: "In progress",
    done: "Done"
  };

  return labels[value] ?? value;
}

function Snapshot({ value }: { value: unknown }) {
  if (value === null || value === undefined) {
    return <p className="text-xs text-dashboard-muted">Not recorded.</p>;
  }

  const saved = asObject(value);
  const tasks = Array.isArray(saved.tasks) ? saved.tasks : [];

  const fields = [
    {
      key: "title",
      label: "Title"
    },
    {
      key: "assigned_to_name",
      label: "Assigned to"
    },
    {
      key: "status",
      label: "Status"
    },
    {
      key: "due_date",
      label: "Deadline"
    }
  ];

  return (
    <div className="space-y-3">
      <dl className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => {
          const raw = saved[field.key];

          const displayed =
            typeof raw !== "string"
              ? "Not recorded"
              : field.key === "due_date"
              ? taskDate(raw, true)
              : field.key === "status"
              ? displayStatus(raw)
              : raw;

          return (
            <div key={field.key} className={FIELD_CLASS}>
              <dt className="text-xs text-dashboard-muted">{field.label}</dt>

              <dd className="mt-2 break-words text-[13px] leading-6">
                {displayed}
              </dd>
            </div>
          );
        })}
      </dl>

      <ul className="space-y-3">
        {tasks.map((value, index) => {
          const item = asObject(value);

          const proof = safeTaskUrl(
            typeof item.proof_photo_url === "string"
              ? item.proof_photo_url
              : null
          );

          const reference = safeTaskUrl(
            typeof item.admin_photo_url === "string"
              ? item.admin_photo_url
              : null
          );

          return (
            <li
              key={typeof item.id === "string" ? item.id : index}
              className={FIELD_CLASS}
            >
              <div className="flex flex-wrap justify-between gap-2">
                <p className="min-w-0 break-words text-[13px] font-medium">
                  {typeof item.task_text === "string"
                    ? item.task_text
                    : "Checklist item"}
                </p>

                <span className="text-xs text-dashboard-muted">
                  {item.done === true ? "Completed" : "Not completed"}
                </span>
              </div>

              {typeof item.note === "string" && item.note && (
                <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6 text-dashboard-muted">
                  {item.note}
                </p>
              )}

              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                {reference && (
                  <a
                    href={reference}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-dashboard-blue hover:underline"
                  >
                    Reference image
                  </a>
                )}

                {proof && (
                  <a
                    href={proof}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-dashboard-blue hover:underline"
                  >
                    Proof image
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function changedItemTitles(event: TaskActivityEntry): string[] {
  if (!event.action.startsWith("item:")) return [];

  const before = asObject(event.old_value);
  const after = asObject(event.new_value);

  const oldItems = Array.isArray(before.tasks)
    ? before.tasks.map(asObject)
    : [];

  const newItems = Array.isArray(after.tasks) ? after.tasks.map(asObject) : [];

  const previous = new Map(
    oldItems
      .filter((item) => typeof item.id === "string")
      .map((item) => [item.id as string, item])
  );

  const current = new Map(
    newItems
      .filter((item) => typeof item.id === "string")
      .map((item) => [item.id as string, item])
  );

  const changed: string[] = [];

  for (const [id, item] of current) {
    const old = previous.get(id);

    const different =
      !old ||
      ["task_text", "note", "admin_photo_url", "proof_photo_url", "done"].some(
        (field) => old[field] !== item[field]
      );

    if (different && typeof item.task_text === "string") {
      changed.push(item.task_text);
    }
  }

  for (const [id, item] of previous) {
    if (!current.has(id) && typeof item.task_text === "string") {
      changed.push(item.task_text);
    }
  }

  return changed;
}

export default function TaskActivity({
  activity,
  disabled,
  onComment
}: TaskActivityProps) {
  const id = useId();

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submitLock = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanedText = text.trim();

    if (submitLock.current || disabled || !cleanedText) {
      return;
    }

    if (cleanedText.length > 4000) {
      setFormError("Comments can contain up to 4000 characters.");
      return;
    }

    submitLock.current = true;
    setSending(true);
    setFormError(null);

    try {
      const saved = await onComment(cleanedText);

      if (saved) {
        setText("");
      } else {
        setFormError(
          "The comment was not saved. Check the request error and try again."
        );
      }
    } catch {
      setFormError("Could not save the comment. Please try again.");
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  }

  return (
    <TaskSection title="Activity & Comments">
      <form onSubmit={(event) => void submit(event)} className="space-y-3">
        <div>
          <label htmlFor={id} className={taskLabel}>
            Add a comment
          </label>

          <textarea
            id={id}
            required
            rows={3}
            maxLength={4000}
            disabled={disabled || sending}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Share an update, question or handoff instruction…"
            className={`${taskInput} resize-y`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs leading-5 text-dashboard-muted">
            Visible to admins and the currently assigned Operator.
          </p>

          <button
            type="submit"
            disabled={disabled || sending || !text.trim()}
            className="dashboard-btn-primary"
          >
            <MessageSquare size={14} aria-hidden="true" />
            {sending ? "Posting…" : "Post comment"}
          </button>
        </div>

        {formError && (
          <p role="alert" className="text-[13px] text-dashboard-red">
            {formError}
          </p>
        )}
      </form>

      <div className="mt-6 space-y-4 border-t border-dashboard-border pt-5">
        {activity.data.map((event) => {
          const appearance = ACTIONS[event.action] ?? {
            title: event.action.replace(/[:_]/g, " "),
            description: "Assignment activity was recorded.",
            icon: Activity,
            color: "bg-dashboard-blue-soft text-dashboard-blue"
          };

          const Icon = appearance.icon;
          const saved = asObject(event.new_value);
          const isComment = event.action === "comment";

          const description =
            isComment && typeof saved.text === "string"
              ? saved.text
              : appearance.description;

          const changedItems = changedItemTitles(event);

          return (
            <article
              key={event.id}
              className="rounded-xl border border-dashboard-border bg-dashboard-surface p-4 sm:p-5"
            >
              <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full ${appearance.color}`}
                  >
                    <Icon size={15} strokeWidth={1.8} />
                  </span>

                  <span className="text-xs font-medium text-dashboard-muted">
                    {isComment ? "Comment" : "Assignment history"}
                  </span>
                </div>

                <time
                  dateTime={event.at}
                  className="text-xs text-dashboard-muted"
                >
                  {taskDate(event.at)}
                </time>
              </header>

              <h3 className="mt-4 text-[15px] font-semibold leading-6">
                {appearance.title}
              </h3>

              <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6 text-dashboard-muted">
                {description}
              </p>

              {changedItems.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {changedItems.map((title, index) => (
                    <li
                      key={`${index}-${title}`}
                      className={`${FIELD_CLASS} break-words text-[13px] leading-6`}
                    >
                      {title}
                    </li>
                  ))}
                </ul>
              )}

              {!isComment && (
                <details className="mt-4">
                  <summary className="cursor-pointer text-xs font-medium text-dashboard-blue">
                    View changes
                  </summary>

                  <div className="mt-4 space-y-5">
                    <div>
                      <h4 className="mb-3 text-[13px] font-semibold">Before</h4>
                      <Snapshot value={event.old_value} />
                    </div>

                    <div>
                      <h4 className="mb-3 text-[13px] font-semibold">After</h4>
                      <Snapshot value={event.new_value} />
                    </div>
                  </div>
                </details>
              )}

              <footer className="mt-5 flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-dashboard-hover text-xs font-semibold"
                >
                  {event.author_name.trim().charAt(0).toUpperCase() || "?"}
                </span>

                <p className="break-words text-[13px] font-medium">
                  {event.author_name}
                </p>
              </footer>
            </article>
          );
        })}

        {activity.data.length === 0 && (
          <p className="py-5 text-center text-[13px] text-dashboard-muted">
            No activity or comments recorded.
          </p>
        )}
      </div>

      {activity.has_more && (
        <p className="mt-4 text-xs leading-5 text-dashboard-muted">
          Showing the latest 100 activity and comment entries. Earlier entries
          remain saved.
        </p>
      )}
    </TaskSection>
  );
}
