"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Check,
  ClipboardList,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2
} from "lucide-react";

import toast from "react-hot-toast";

import { taskError, useTaskResource } from "@/hooks/tasks/useTaskResource";

import { tasksService } from "@/services/tasks.service";
import { useAuthStore } from "@/store/auth.store";

import TaskActivity from "@/components/dashboard/tasks/TaskActivity";
import TaskAssignmentModal from "@/components/dashboard/tasks/TaskAssignmentModal";
import TaskDetailsTabs from "@/components/dashboard/tasks/TaskDetailsTabs";

import TaskActionModal, {
  type TaskAction,
  type TaskActionValues
} from "@/components/dashboard/tasks/TaskActionModal";

import {
  safeTaskUrl,
  taskDate,
  TaskSection,
  TaskStatusBadge
} from "@/components/dashboard/tasks/TaskPrimitives";

interface TaskDetailsContainerProps {
  assignmentId: string;
}

interface SelectedAction {
  scope: string;
  action: TaskAction;
}

export default function TaskDetailsContainer({
  assignmentId
}: TaskDetailsContainerProps) {
  const router = useRouter();

  const loader = useCallback(
    async (signal: AbortSignal) => {
      const [assignment, activity] = await Promise.all([
        tasksService.get(assignmentId, signal),
        tasksService.activity(assignmentId, signal)
      ]);

      return { assignment, activity };
    },
    [assignmentId]
  );

  const resource = useTaskResource(`assignment:${assignmentId}`, loader);

  const scope = JSON.stringify([assignmentId, resource.accountId]);

  const scopeRef = useRef(scope);
  scopeRef.current = scope;

  const mounted = useRef(false);
  const lock = useRef(false);

  const [editing, setEditing] = useState<string | null>(null);

  const [selected, setSelected] = useState<SelectedAction | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const action = selected?.scope === scope ? selected.action : null;

  const editorOpen = editing === scope;
  const modalOpen = editorOpen || Boolean(action);
  const blocked = busy || resource.refreshing;

  function openAction(next: TaskAction) {
    if (blocked || modalOpen) return;

    setError(null);
    setSelected({
      scope,
      action: next
    });
  }

  function closeAction() {
    if (lock.current) return;

    setSelected(null);
    setError(null);
  }

  function refreshAssignment() {
    void resource.refresh();
  }

  async function run(
    work: () => Promise<unknown>,
    successMessage: string,
    deleted = false
  ): Promise<boolean> {
    const actor = useAuthStore.getState().user;

    if (
      lock.current ||
      resource.refreshing ||
      !actor?.roles.includes("admin")
    ) {
      return false;
    }

    const actorId = actor.id;
    const requestedScope = scope;

    function isCurrentAccount() {
      const current = useAuthStore.getState().user;

      return (
        mounted.current &&
        scopeRef.current === requestedScope &&
        current?.id === actorId &&
        Boolean(current?.roles.includes("admin"))
      );
    }

    lock.current = true;
    setBusy(true);
    setError(null);

    try {
      try {
        await work();
      } catch (failure) {
        if (isCurrentAccount()) {
          setError(taskError(failure));
        }

        return false;
      }

      if (!isCurrentAccount()) return false;

      toast.success(successMessage);

      if (deleted) {
        router.replace("/dashboard/admin/tasks");
        return true;
      }

      const refreshed = await resource.refresh();

      if (!isCurrentAccount()) return false;

      if (!refreshed) {
        toast.error("Change saved, but the assignment could not refresh.");
      }

      return true;
    } finally {
      lock.current = false;

      if (mounted.current) {
        setBusy(false);
      }
    }
  }

  async function submitAction(values: TaskActionValues): Promise<boolean> {
    if (!action) return false;

    switch (action.kind) {
      case "add":
        return run(
          () =>
            tasksService.addItem(assignmentId, {
              task_text: values.task_text,
              note: values.note,
              admin_photo_url: values.admin_photo_url
            }),
          "Checklist item added."
        );

      case "edit":
        return run(
          () =>
            tasksService.updateItem(assignmentId, action.item.id, {
              task_text: values.task_text,
              note: values.note,
              admin_photo_url: values.admin_photo_url
            }),
          "Checklist item updated."
        );

      case "proof":
        return run(
          () =>
            tasksService.completeItem(assignmentId, action.item.id, {
              done: action.item.done,
              proof_photo_url: values.proof_photo_url
            }),
          "Proof image updated."
        );

      case "remove":
        return run(
          () => tasksService.removeItem(assignmentId, action.item.id),
          "Checklist item deleted."
        );

      case "delete":
        return run(
          () => tasksService.remove(assignmentId),
          "Assignment deleted.",
          true
        );
    }
  }

  if (!resource.initialized || resource.loading) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading assignment…
      </p>
    );
  }

  if (!resource.allowed) {
    return (
      <p role="alert" className="py-10 text-dashboard-muted">
        You do not have access to this page.
      </p>
    );
  }

  if (!resource.data) {
    return (
      <section className="dashboard-card space-y-4 p-5">
        <p role="alert" className="text-[13px] text-dashboard-red">
          {resource.error || "Assignment unavailable."}
        </p>

        <button
          type="button"
          onClick={refreshAssignment}
          className="dashboard-btn-secondary"
        >
          Try again
        </button>

        <Link
          href="/dashboard/admin/tasks"
          className="block text-[13px] text-dashboard-blue"
        >
          Back to Tasks
        </Link>
      </section>
    );
  }

  const { assignment, activity } = resource.data;

  const information = [
    {
      label: "Assigned to",
      value:
        assignment.assignee.profiles?.display_name || assignment.assignee.email
    },
    {
      label: "Assigned by",
      value:
        assignment.assigner?.profiles?.display_name ||
        assignment.assigner?.email ||
        assignment.assigned_by_name ||
        "Not recorded"
    },
    {
      label: "Due date",
      value: taskDate(assignment.due_date, true)
    },
    {
      label: "Created",
      value: taskDate(assignment.created_at)
    },
    {
      label: "Last updated",
      value: taskDate(assignment.updated_at)
    }
  ];

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header>
        <Link
          href="/dashboard/admin/tasks"
          className="text-[13px] text-dashboard-muted hover:underline"
        >
          ← Back to Tasks
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-dashboard-hover text-dashboard-blue"
          >
            <ClipboardList size={21} strokeWidth={1.75} />
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="break-words text-2xl font-semibold">
              {assignment.title}
            </h1>

            <p className="mt-1 text-xs text-dashboard-muted">
              General staff assignment · no production timer
            </p>
          </div>

          <TaskStatusBadge status={assignment.status} />
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={blocked || modalOpen}
            onClick={refreshAssignment}
            className="dashboard-btn-secondary"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={resource.refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            disabled={blocked || modalOpen}
            onClick={() => {
              setError(null);
              setEditing(scope);
            }}
            className="dashboard-btn-secondary"
          >
            <Pencil size={14} aria-hidden="true" />
            Edit assignment
          </button>

          {assignment.status === "open" && (
            <button
              type="button"
              disabled={blocked || modalOpen}
              onClick={() =>
                void run(
                  () => tasksService.start(assignmentId),
                  "Assignment started."
                )
              }
              className="dashboard-btn-primary"
            >
              <Play size={14} aria-hidden="true" />
              Start work
            </button>
          )}

          <button
            type="button"
            disabled={blocked || modalOpen || assignment.tasks.length >= 100}
            onClick={() => openAction({ kind: "add" })}
            className="dashboard-btn-secondary"
          >
            <Plus size={14} aria-hidden="true" />
            Add checklist item
          </button>

          <button
            type="button"
            disabled={blocked || modalOpen}
            onClick={() => openAction({ kind: "delete" })}
            className="dashboard-btn-secondary text-dashboard-red"
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete assignment
          </button>
        </div>
      </header>

      {(resource.error || (error && !action)) && (
        <p
          role="alert"
          className="rounded-lg bg-dashboard-hover p-4 text-[13px] text-dashboard-red"
        >
          {resource.error || error}
        </p>
      )}

      <TaskDetailsTabs>
        {{
          overview: (
            <>
              <TaskSection title="Assignment information">
                <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  {information.map((item) => (
                    <div key={item.label} className="min-w-0">
                      <dt className="text-[13px] text-dashboard-muted">
                        {item.label}
                      </dt>

                      <dd className="mt-2 break-words text-[13px] leading-6">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </TaskSection>

              <TaskSection title="Completion overview">
                <dl className="grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      label: "Total items",
                      value: assignment.progress.total
                    },
                    {
                      label: "Completed",
                      value: assignment.progress.completed
                    },
                    {
                      label: "Remaining",
                      value: assignment.progress.remaining
                    }
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-dashboard-border bg-dashboard-hover p-4"
                    >
                      <dt className="text-xs text-dashboard-muted">
                        {item.label}
                      </dt>

                      <dd className="mt-3 text-xl font-semibold tabular-nums">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-[13px]">
                    <span className="text-dashboard-muted">
                      Checklist completion
                    </span>

                    <span>{assignment.progress.percentage}%</span>
                  </div>

                  <progress
                    aria-label="Checklist completion"
                    max={100}
                    value={assignment.progress.percentage}
                    className="h-2 w-full accent-blue-600"
                  />
                </div>

                <p className="mt-3 text-xs leading-5 text-dashboard-muted">
                  The assignment becomes Done when every checklist item is
                  completed. Reopening an item returns it to In progress.
                </p>
              </TaskSection>
            </>
          ),

          checklist: (
            <TaskSection title="Checklist items">
              <ol className="space-y-4">
                {assignment.tasks.map((item) => {
                  const reference = safeTaskUrl(item.admin_photo_url);

                  const proof = safeTaskUrl(item.proof_photo_url);

                  return (
                    <li
                      key={item.id}
                      className="rounded-lg border border-dashboard-border p-4"
                    >
                      <header className="flex flex-wrap items-start justify-between gap-3">
                        <h3 className="min-w-0 flex-1 break-words text-[13px] font-medium leading-6">
                          {item.task_text}
                        </h3>

                        <span
                          className={`
                            inline-flex rounded-full px-2 py-0.5
                            text-xs font-medium
                            ${
                              item.done
                                ? "bg-dashboard-green-soft text-dashboard-green"
                                : "bg-dashboard-hover text-dashboard-muted"
                            }
                          `}
                        >
                          {item.done ? "Completed" : "Not completed"}
                        </span>
                      </header>

                      {item.note && (
                        <div className="mt-3 rounded-lg bg-[#EAECF0] p-3 dark:bg-slate-800">
                          <p className="whitespace-pre-wrap break-words text-[13px] leading-6">
                            {item.note}
                          </p>
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap gap-3 text-xs">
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

                        {item.done_at && (
                          <span className="text-dashboard-muted">
                            Completed {taskDate(item.done_at)}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={blocked || modalOpen}
                          onClick={() =>
                            void run(
                              () =>
                                tasksService.completeItem(
                                  assignmentId,
                                  item.id,
                                  { done: !item.done }
                                ),
                              item.done
                                ? "Checklist item reopened."
                                : "Checklist item completed."
                            )
                          }
                          className={
                            item.done
                              ? "dashboard-btn-secondary"
                              : "dashboard-btn-primary"
                          }
                        >
                          {item.done ? (
                            <RotateCcw size={14} aria-hidden="true" />
                          ) : (
                            <Check size={14} aria-hidden="true" />
                          )}

                          {item.done ? "Reopen item" : "Complete item"}
                        </button>

                        <button
                          type="button"
                          disabled={blocked || modalOpen}
                          onClick={() => openAction({ kind: "edit", item })}
                          className="dashboard-btn-secondary"
                        >
                          Edit item
                        </button>

                        <button
                          type="button"
                          disabled={blocked || modalOpen}
                          onClick={() => openAction({ kind: "proof", item })}
                          className="dashboard-btn-secondary"
                        >
                          Proof image
                        </button>

                        <button
                          type="button"
                          disabled={
                            blocked || modalOpen || assignment.tasks.length <= 1
                          }
                          onClick={() => openAction({ kind: "remove", item })}
                          className="dashboard-btn-secondary text-dashboard-red"
                        >
                          Delete item
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {assignment.tasks.length === 0 && (
                <p className="text-[13px] text-dashboard-muted">
                  No checklist items. Add an item before completing this
                  assignment.
                </p>
              )}
            </TaskSection>
          ),

          activity: (
            <TaskActivity
              key={scope}
              activity={activity}
              disabled={blocked || modalOpen}
              onComment={(text) =>
                run(
                  () => tasksService.addComment(assignmentId, text),
                  "Comment added."
                )
              }
            />
          )
        }}
      </TaskDetailsTabs>

      {editorOpen && (
        <TaskAssignmentModal
          key={`${scope}-edit`}
          assignment={assignment}
          onClose={() => setEditing(null)}
          onSaved={resource.refresh}
        />
      )}

      {action && (
        <TaskActionModal
          key={`${scope}-${action.kind}-${
            "item" in action ? action.item.id : ""
          }`}
          assignment={assignment}
          action={action}
          busy={blocked}
          error={error}
          onClose={closeAction}
          onSubmit={submitAction}
        />
      )}
    </section>
  );
}
