"use client";

import { useId, useRef } from "react";

import { Activity, ChevronDown, RefreshCw } from "lucide-react";

import { useOperations } from "@/hooks/operations/useOperations";

import {
  OperationsMaterialsTable,
  OperationsShippingTable
} from "@/components/dashboard/operations/OperationsWorkTable";

import {
  operationsDate,
  operationsLabel
} from "@/lib/operations/operations-display";

import type { OperationsView } from "@/types/operations";

const VIEWS: Array<{
  key: OperationsView;
  label: string;
  description: string;
}> = [
  {
    key: "running",
    label: "Running",
    description: "Unshipped materials with a running timer."
  },
  {
    key: "paused",
    label: "Paused",
    description: "Unshipped materials with a paused timer."
  },
  {
    key: "overdue",
    label: "Overdue",
    description:
      "Unshipped materials whose material deadline has passed. Closed boxes remain visible."
  },
  {
    key: "unassigned",
    label: "Unassigned",
    description:
      "Materials in open boxes with no assignment for their current production stage."
  },
  {
    key: "shipping",
    label: "Ready to ship",
    description:
      "Closed, nonempty boxes with every material Ready and no active or legacy work."
  }
];

const STAGES = [
  "received",
  "inspected",
  "cleaning",
  "baking",
  "ingest",
  "qc",
  "restoration",
  "ready"
];

export default function OperationsContainer() {
  const operations = useOperations();
  const id = useId();

  const tabButtons = useRef<Array<HTMLButtonElement | null>>([]);

  if (!operations.initialized) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading operations…
      </p>
    );
  }

  if (!operations.allowed) {
    return (
      <p role="alert" className="py-10 text-dashboard-muted">
        Administrator access is required.
      </p>
    );
  }

  const individual = operations.summary?.individual;

  const busy = operations.refreshing || operations.searching;

  const queueLoading = operations.queueLoading || operations.searching;

  const currentView = VIEWS.find((item) => item.key === operations.view)!;

  const metrics: Array<{
    label: string;
    value: number | undefined;
    view?: OperationsView;
    color: string;
  }> = [
    {
      label: "Unshipped materials",
      value: individual?.total_unshipped_materials,
      color: "text-dashboard-text"
    },
    {
      label: "Running",
      value: individual?.running_materials,
      view: "running",
      color: "text-dashboard-blue"
    },
    {
      label: "Paused",
      value: individual?.paused_materials,
      view: "paused",
      color: "text-dashboard-amber"
    },
    {
      label: "Overdue",
      value: individual?.overdue_materials,
      view: "overdue",
      color: "text-dashboard-red"
    },
    {
      label: "Unassigned",
      value: individual?.unassigned_materials,
      view: "unassigned",
      color: "text-dashboard-purple"
    },
    {
      label: "Ready-to-ship boxes",
      value: individual?.ready_to_ship_boxes,
      view: "shipping",
      color: "text-dashboard-green"
    }
  ];

  function chooseView(view: OperationsView) {
    operations.setView(view);
  }

  const start =
    operations.total === 0 ? 0 : (operations.page - 1) * operations.limit + 1;

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-dashboard-green-soft text-dashboard-green"
          >
            <Activity size={22} strokeWidth={1.75} />
          </span>

          <div>
            <h1 className="text-2xl font-semibold">Operations</h1>

            <p className="mt-1 text-[13px] text-dashboard-muted">
              Current production work and items needing attention.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void operations.refresh()}
          className="dashboard-btn-secondary"
        >
          <RefreshCw
            size={15}
            aria-hidden="true"
            className={operations.refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </header>

      {operations.summaryError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashboard-border bg-dashboard-surface p-4"
        >
          <p className="text-[13px] text-dashboard-red">
            Summary: {operations.summaryError}
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => void operations.refreshSummary()}
            className="dashboard-btn-secondary"
          >
            Retry summary
          </button>
        </div>
      )}

      <div
        aria-busy={operations.summaryLoading}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {metrics.map((metric) => {
          const content = (
            <>
              <span className="block text-xs text-dashboard-muted">
                {metric.label}
              </span>

              <span
                className={`mt-3 block text-2xl font-semibold tabular-nums ${metric.color}`}
              >
                {metric.value ?? "—"}
              </span>
            </>
          );

          const className =
            "rounded-xl border border-dashboard-border " +
            "bg-dashboard-surface p-5 text-left";

          return metric.view ? (
            <button
              key={metric.label}
              type="button"
              onClick={() => chooseView(metric.view!)}
              className={`
                ${className}
                transition-colors hover:border-dashboard-blue/40
                focus-visible:outline-2
                focus-visible:outline-dashboard-focus
              `}
            >
              {content}
            </button>
          ) : (
            <div key={metric.label} className={className}>
              {content}
            </div>
          );
        })}
      </div>

      <p className="text-xs leading-5 text-dashboard-muted">
        Counts are global and may overlap. Search and stage filters affect the
        work list below.
        {operations.summary && (
          <> Snapshot: {operationsDate(operations.summary.server_now)}.</>
        )}
      </p>

      {individual && (
        <section className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5">
          <h2 className="text-[15px] font-semibold">
            Individual materials by stage
          </h2>

          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {individual.stages.map((item) => (
              <div
                key={item.stage}
                className="rounded-lg bg-[#F3F6F4] p-3 dark:bg-slate-900"
              >
                <dt className="text-xs text-dashboard-muted">
                  {operationsLabel(item.stage)}
                </dt>

                <dd className="mt-2 text-lg font-semibold tabular-nums">
                  {item.count}
                </dd>
              </div>
            ))}
          </dl>

          {individual.needs_review > 0 && (
            <p className="mt-4 text-xs text-dashboard-amber">
              {individual.needs_review} material(s) have an unknown or missing
              stage.
            </p>
          )}
        </section>
      )}

      <section className="space-y-4">
        <div
          role="tablist"
          aria-label="Operations work lists"
          className="flex gap-1 overflow-x-auto rounded-lg bg-dashboard-hover p-1.5"
        >
          {VIEWS.map((item, index) => {
            const selected = operations.view === item.key;

            return (
              <button
                key={item.key}
                ref={(element) => {
                  tabButtons.current[index] = element;
                }}
                id={`${id}-${item.key}-tab`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${id}-${item.key}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => chooseView(item.key)}
                onKeyDown={(event) => {
                  let target: number;

                  if (event.key === "ArrowRight") {
                    target = (index + 1) % VIEWS.length;
                  } else if (event.key === "ArrowLeft") {
                    target = (index - 1 + VIEWS.length) % VIEWS.length;
                  } else if (event.key === "Home") {
                    target = 0;
                  } else if (event.key === "End") {
                    target = VIEWS.length - 1;
                  } else {
                    return;
                  }

                  event.preventDefault();
                  chooseView(VIEWS[target].key);
                  tabButtons.current[target]?.focus();
                }}
                className={`
                  min-h-10 flex-1 whitespace-nowrap rounded-md
                  px-4 py-2 text-xs font-medium
                  focus-visible:outline-2
                  focus-visible:outline-dashboard-focus
                  ${
                    selected
                      ? "bg-dashboard-surface text-dashboard-text shadow-sm"
                      : "text-dashboard-muted hover:text-dashboard-text"
                  }
                `}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-[15px] font-semibold">{currentView.label}</h2>

            <p className="mt-1 text-xs leading-6 text-dashboard-muted">
              {currentView.description}
            </p>

            <p className="mt-1 text-xs text-dashboard-muted">
              Search by Material ID, internal ID, box, INV, or job contact using
              the top bar.
            </p>
          </div>

          {operations.view !== "shipping" && (
            <label className="w-full space-y-2 sm:w-52">
              <span className="block text-xs text-dashboard-muted">
                Current stage
              </span>

              <div className="relative">
                <select
                  value={operations.stage}
                  onChange={(event) => operations.setStage(event.target.value)}
                  className="dashboard-input min-h-10 w-full appearance-none py-2 pl-3 pr-10 text-[13px]"
                >
                  <option value="">All stages</option>

                  {STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {operationsLabel(stage)}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-dashboard-muted"
                />
              </div>
            </label>
          )}
        </div>

        {operations.queueError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashboard-border p-4"
          >
            <p className="text-[13px] text-dashboard-red">
              {operations.queueError}
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={() => void operations.refreshQueue()}
              className="dashboard-btn-secondary"
            >
              Try again
            </button>
          </div>
        )}

        {VIEWS.map((item) => (
          <div
            key={item.key}
            id={`${id}-${item.key}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-${item.key}-tab`}
            hidden={operations.view !== item.key}
            tabIndex={0}
            className="overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface focus-visible:outline-2 focus-visible:outline-dashboard-focus"
          >
            {operations.view === item.key && (
              <div aria-busy={queueLoading || operations.refreshing}>
                {item.key === "shipping" ? (
                  <OperationsShippingTable
                    boxes={
                      operations.queue?.kind === "shipping"
                        ? operations.queue.response.data
                        : []
                    }
                    loading={queueLoading}
                    error={operations.queueError}
                  />
                ) : (
                  <OperationsMaterialsTable
                    materials={
                      operations.queue?.kind === "materials"
                        ? operations.queue.response.data
                        : []
                    }
                    view={item.key}
                    loading={queueLoading}
                    error={operations.queueError}
                  />
                )}

                <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashboard-border p-5 text-[13px]">
                  <p className="text-dashboard-muted">
                    Showing {start}–
                    {Math.min(
                      operations.page * operations.limit,
                      operations.total
                    )}{" "}
                    of {operations.total}
                  </p>

                  <nav
                    aria-label="Operations pagination"
                    className="flex items-center gap-3"
                  >
                    <button
                      type="button"
                      disabled={
                        busy ||
                        queueLoading ||
                        Boolean(operations.queueError) ||
                        operations.page <= 1
                      }
                      onClick={() => operations.setPage(operations.page - 1)}
                      className="dashboard-btn-secondary"
                    >
                      Previous
                    </button>

                    <span>
                      Page {operations.page} of {operations.totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={
                        busy ||
                        queueLoading ||
                        Boolean(operations.queueError) ||
                        operations.page >= operations.totalPages
                      }
                      onClick={() => operations.setPage(operations.page + 1)}
                      className="dashboard-btn-secondary"
                    >
                      Next
                    </button>
                  </nav>
                </footer>
              </div>
            )}
          </div>
        ))}
      </section>

      {operations.summary && (
        <section className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5">
          <h2 className="text-[15px] font-semibold">POV materials</h2>

          <p className="mt-1 text-xs leading-6 text-dashboard-muted">
            Materials in unfinished POV projects, including paused projects.
            These use POV statuses, not Individual stages.
          </p>

          {operations.summary.pov.statuses.length === 0 ? (
            <p className="mt-4 text-[13px] text-dashboard-muted">
              No materials in unfinished POV projects.
            </p>
          ) : (
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              {operations.summary.pov.statuses.map((item) => (
                <div
                  key={item.status}
                  className="rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900"
                >
                  <dt className="text-xs text-dashboard-muted">
                    {operationsLabel(item.status)}
                  </dt>

                  <dd className="mt-2 text-xl font-semibold tabular-nums">
                    {item.count}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}
    </section>
  );
}
