"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, Plus, RefreshCw } from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useTaskResource } from "@/hooks/tasks/useTaskResource";
import { tasksService } from "@/services/tasks.service";
import TaskAssignmentModal from "@/components/dashboard/tasks/TaskAssignmentModal";
import {
  taskDate,
  TaskStatusBadge
} from "@/components/dashboard/tasks/TaskPrimitives";
export default function TasksContainer() {
  const { search } = useDashboard();
  const query = useDebouncedValue(search.trim());
  const [pagination, setPagination] = useState({ query: "", page: 1 });
  const page = pagination.query === query ? pagination.page : 1;
  const loader = useCallback(
    (signal: AbortSignal) =>
      tasksService.list(
        { page, limit: 10, search: query || undefined },
        signal
      ),
    [page, query]
  );
  const resource = useTaskResource(`assignments:${query}:${page}`, loader);
  const [editorAccount, setEditorAccount] = useState<string | null>(null);
  const lastPage = Math.max(1, resource.data?.meta.totalPages ?? 1);
  useEffect(() => {
    if (resource.data && page > lastPage)
      setPagination({ query, page: lastPage });
  }, [resource.data, lastPage, page, query]);
  if (!resource.initialized)
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading Tasks…
      </p>
    );
  if (!resource.allowed)
    return <p role="alert">You do not have access to this page.</p>;
  const pending = resource.refreshing || search.trim() !== query;
  const rows = resource.data?.data ?? [];
  const total = resource.data?.meta.total ?? 0;
  return (
    <section dir="ltr" className="space-y-6 text-dashboard-text">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-dashboard-hover text-dashboard-cyan"
            >
              <ClipboardList size={21} strokeWidth={1.75} />
            </span>

            <h1 className="text-2xl font-semibold">Tasks</h1>
          </div>
          <p className="mt-2 text-sm text-dashboard-muted">
            General staff assignments and checklists. Search assignment titles
            using the top bar.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => void resource.refresh()}
            className="dashboard-btn-secondary"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setEditorAccount(resource.accountId ?? null)}
            className="dashboard-btn-primary"
          >
            <Plus size={15} />
            Create assignment
          </button>
        </div>
      </header>
      {resource.error && (
        <div
          role="alert"
          className="rounded-lg bg-dashboard-hover p-4 text-[13px] text-dashboard-red"
        >
          {resource.error}
          <button
            type="button"
            disabled={pending}
            onClick={() => void resource.refresh()}
            className="dashboard-btn-secondary ml-3"
          >
            Try again
          </button>
        </div>
      )}
      <div
        className="overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface"
        aria-busy={pending}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-[13px]">
            <caption className="sr-only">Staff assignments</caption>
            <thead className="bg-dashboard-hover text-dashboard-muted">
              <tr>
                {[
                  "Assignment",
                  "Assigned to",
                  "Due date",
                  "Status",
                  "Progress",
                  "Action"
                ].map((label) => (
                  <th key={label} scope="col" className="px-5 py-4 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resource.loading || !rows.length ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-dashboard-muted"
                  >
                    {resource.loading
                      ? "Loading assignments…"
                      : resource.error
                      ? "Assignments could not be loaded."
                      : "No assignments found."}
                  </td>
                </tr>
              ) : (
                rows.map((assignment) => (
                  <tr
                    key={assignment.id}
                    className="border-t border-dashboard-border hover:bg-dashboard-hover/50"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/dashboard/admin/tasks/${encodeURIComponent(
                          assignment.id
                        )}`}
                        className="font-medium text-dashboard-blue hover:underline"
                      >
                        {assignment.title}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      {assignment.assignee.profiles?.display_name ||
                        assignment.assignee.email}
                    </td>
                    <td className="px-5 py-4">
                      {taskDate(assignment.due_date, true)}
                    </td>
                    <td className="px-5 py-4">
                      <TaskStatusBadge status={assignment.status} />
                    </td>
                    <td className="px-5 py-4">
                      {assignment.progress.completed} /{" "}
                      {assignment.progress.total} ·{" "}
                      {assignment.progress.percentage}%
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <Link
                        href={`/dashboard/admin/tasks/${encodeURIComponent(
                          assignment.id
                        )}`}
                        className="text-xs font-medium text-dashboard-blue hover:underline"
                      >
                        Open details
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashboard-border p-5 text-xs">
          <span className="text-dashboard-muted">
            {pending
              ? "Loading results…"
              : `Showing ${total === 0 ? 0 : (page - 1) * 10 + 1}–${Math.min(
                  page * 10,
                  total
                )} of ${total}`}
          </span>
          <nav
            aria-label="Assignments pagination"
            className="flex items-center gap-3"
          >
            <button
              type="button"
              disabled={pending || !!resource.error || page <= 1}
              onClick={() => setPagination({ query, page: page - 1 })}
              className="dashboard-btn-secondary"
            >
              Previous
            </button>
            <span>
              {page} / {lastPage}
            </span>
            <button
              type="button"
              disabled={pending || !!resource.error || page >= lastPage}
              onClick={() => setPagination({ query, page: page + 1 })}
              className="dashboard-btn-secondary"
            >
              Next
            </button>
          </nav>
        </footer>
      </div>
      {editorAccount && editorAccount === resource.accountId && (
        <TaskAssignmentModal
          key={editorAccount}
          onClose={() => setEditorAccount(null)}
          onSaved={resource.refresh}
        />
      )}
    </section>
  );
}
