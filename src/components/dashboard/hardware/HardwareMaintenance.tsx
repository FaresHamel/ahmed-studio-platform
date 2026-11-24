"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Settings2, Wrench } from "lucide-react";
import toast from "react-hot-toast";

import { adminRequestError, useAdminResource } from "@/hooks/useAdminResource";

import { useAuthStore } from "@/store/auth.store";
import { hardwareMaintenanceService } from "@/services/hardware-maintenance.service";

import { hardwareDate, hardwareHours } from "@/lib/hardware/hardware-display";

import { routineLabel } from "@/types/hardware-maintenance";
import type { HardwareAsset } from "@/types/hardware";

import HardwareMaintenanceModal, {
  type MaintenanceAction,
  type MaintenanceFormValues
} from "./HardwareMaintenanceModal";

interface Props {
  asset: HardwareAsset;
  pageBusy: boolean;
  onUpdated: () => Promise<boolean>;
}

function checklistItems(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.label !== "string" ||
      typeof item.passed !== "boolean"
    ) {
      return [];
    }

    return [
      {
        label: item.label as string,
        passed: item.passed as boolean
      }
    ];
  });
}

export default function HardwareMaintenance({
  asset,
  pageBusy,
  onUpdated
}: Props) {
  const loader = useCallback(
    async (signal: AbortSignal) => {
      const [status, history] = await Promise.all([
        hardwareMaintenanceService.status(asset.id, signal),
        hardwareMaintenanceService.history(asset.id, signal)
      ]);

      return { status, history };
    },
    [asset.id]
  );

  const resource = useAdminResource(`hardware-maintenance:${asset.id}`, loader);

  const [action, setAction] = useState<MaintenanceAction | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mounted = useRef(false);
  const lock = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const status = resource.data?.status;
  const history = resource.data?.history;

  const archived = Boolean(asset.archived_at);
  const busy = saving || pageBusy || resource.refreshing;

  function open(next: MaintenanceAction) {
    if (busy || archived || action) return;

    setError(null);
    setAction(next);
  }

  async function submit(values: MaintenanceFormValues) {
    const actor = useAuthStore.getState().user;
    const requestedAction = action;

    if (
      lock.current ||
      pageBusy ||
      !requestedAction ||
      !actor?.roles.includes("admin")
    ) {
      return;
    }

    lock.current = true;
    setSaving(true);
    setError(null);

    function isCurrent() {
      const current = useAuthStore.getState().user;

      return (
        mounted.current &&
        current?.id === actor!.id &&
        Boolean(current.roles.includes("admin"))
      );
    }

    try {
      try {
        switch (requestedAction.kind) {
          case "configure":
            await hardwareMaintenanceService.configure(asset.id, {
              enabled_routines: values.enabled,
              annual_routine_start_at: values.annualStart,
              reason: values.notes
            });
            break;

          case "template":
            await hardwareMaintenanceService.saveTemplate({
              device_type: asset.device_type,
              routine_type: requestedAction.routine,
              checklist: values.checklist
            });
            break;

          case "complete":
            await hardwareMaintenanceService.complete(
              asset.id,
              requestedAction.routine,
              {
                checklist: values.results,
                notes: values.notes
              }
            );
            break;

          case "snooze":
            await hardwareMaintenanceService.snooze(
              asset.id,
              requestedAction.routine,
              {
                snoozed_until: values.snoozedUntil,
                reason: values.notes
              }
            );
            break;
        }
      } catch (failure) {
        if (isCurrent()) {
          setError(
            adminRequestError(failure, "Could not save the maintenance action.")
          );
        }

        return;
      }

      if (!isCurrent()) return;

      toast.success("Maintenance action saved.");
      setAction(null);

      const results = await Promise.allSettled([
        resource.refresh(),
        onUpdated()
      ]);

      if (
        isCurrent() &&
        results.some(
          (result) =>
            result.status === "rejected" ||
            (result.status === "fulfilled" && !result.value)
        )
      ) {
        toast.error(
          "Changes saved, but some information could not refresh. Reload the page."
        );
      }
    } finally {
      lock.current = false;

      if (mounted.current) setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold">Equipment maintenance</h2>

          <p className="mt-1 text-xs leading-5 text-dashboard-muted">
            Routines, reminders, and recorded servicing.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy || Boolean(action)}
            onClick={() => void resource.refresh()}
            className="dashboard-btn-secondary"
          >
            <RefreshCw
              size={15}
              aria-hidden="true"
              className={resource.refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {!archived && status && (
            <button
              type="button"
              disabled={busy || Boolean(action) || Boolean(resource.error)}
              onClick={() => open({ kind: "configure" })}
              className="dashboard-btn-secondary"
            >
              <Settings2 size={15} aria-hidden="true" />
              Configure routines
            </button>
          )}
        </div>
      </header>

      {resource.error && (
        <p role="alert" className="text-[13px] text-dashboard-red">
          {resource.error}
        </p>
      )}

      {resource.loading && (
        <p role="status" className="text-[13px] text-dashboard-muted">
          Loading maintenance…
        </p>
      )}

      {status && (
        <>
          <div className="rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900">
            <p className="text-xs text-dashboard-muted">
              Installed hours at last refresh
            </p>

            <p className="mt-1 text-xl font-semibold tabular-nums">
              {hardwareHours(status.operation_hours)}
            </p>
          </div>

          {status.routines.length === 0 && (
            <p className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5 text-[13px] text-dashboard-muted">
              No routines enabled. Configure the routines relevant to this
              device.
            </p>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            {status.routines.map((routine) => {
             const label = routine.due
               ? routine.snoozed
                 ? "Due — reminder snoozed"
                 : "Maintenance due"
               : routine.warning
               ? routine.snoozed
                 ? "Due soon — reminder snoozed"
                 : "Due soon"
               : "Not due";

             const badgeColor = routine.due
               ? "bg-dashboard-red-soft text-dashboard-red"
               : routine.warning
               ? "bg-dashboard-amber-soft text-dashboard-amber"
               : "bg-dashboard-green-soft text-dashboard-green";

             const progressColor = routine.due
               ? "bg-dashboard-red"
               : routine.warning
               ? "bg-dashboard-amber"
               : "bg-dashboard-green";

              return (
                <section
                  key={routine.routine_type}
                  className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5"
                >
                  <header className="flex items-start justify-between gap-3">
                    <h3 className="text-[13px] font-semibold leading-6">
                      {routineLabel(routine.routine_type)}
                    </h3>

                    <span
                      className={`
    shrink-0 rounded-full px-2.5 py-1
    text-xs font-medium ${badgeColor}
  `}
                    >
                      {label}
                    </span>
                  </header>
                  {routine.progress_percent !== null && (
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                        <span className="text-dashboard-muted">
                          Maintenance interval used
                        </span>

                        <span className="font-medium tabular-nums">
                          {Math.floor(routine.progress_percent)}%
                        </span>
                      </div>

                      <div
                        role="progressbar"
                        aria-label={`${routineLabel(
                          routine.routine_type
                        )} interval used`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.floor(routine.progress_percent)}
                        className="h-2 overflow-hidden rounded-full bg-dashboard-hover"
                      >
                        <div
                          className={`h-full rounded-full transition-[width] ${progressColor}`}
                          style={{
                            width: `${routine.progress_percent}%`
                          }}
                        />
                      </div>

                      <p className="mt-2 text-xs leading-5 text-dashboard-muted">
                        {routine.due
                          ? "The maintenance interval has been reached."
                          : routine.routine_type === "annual"
                          ? `${routine.remaining_days ?? 0} days remaining.`
                          : `${hardwareHours(
                              routine.remaining_hours ?? undefined
                            )} remaining.`}
                      </p>
                    </div>
                  )}
                  <dl className="mt-4 space-y-3 text-[13px]">
                    <div>
                      <dt className="text-xs text-dashboard-muted">
                        {routine.routine_type === "annual"
                          ? "Next due date"
                          : "Next due at"}
                      </dt>

                      <dd className="mt-1">
                        {routine.routine_type === "annual"
                          ? hardwareDate(routine.due_at, true)
                          : routine.due_hours === null
                          ? "Not configured"
                          : hardwareHours(routine.due_hours)}
                      </dd>
                    </div>

                    {routine.snoozed && (
                      <div>
                        <dt className="text-xs text-dashboard-muted">
                          Snoozed until
                        </dt>
                        <dd className="mt-1">
                          {hardwareDate(routine.snoozed_until)}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {!routine.template && (
                    <p className="mt-4 text-xs leading-5 text-dashboard-amber">
                      Configure a checklist template before recording this
                      routine.
                    </p>
                  )}

                  {!routine.eligible && (
                    <p className="mt-4 text-xs leading-5 text-dashboard-muted">
                      {archived
                        ? "Archived equipment is read-only."
                        : routine.routine_type === "annual"
                        ? "Annual maintenance requires Ready equipment with no open repair or active test."
                        : "This routine requires Ready or installed equipment with no open repair or active test."}
                    </p>
                  )}

                  {!archived && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={
                          busy || Boolean(action) || Boolean(resource.error)
                        }
                        onClick={() =>
                          open({
                            kind: "template",
                            routine: routine.routine_type
                          })
                        }
                        className="dashboard-btn-secondary"
                      >
                        {routine.template ? "Edit checklist" : "Set checklist"}
                      </button>

                      <button
                        type="button"
                        disabled={
                          busy ||
                          Boolean(action) ||
                          Boolean(resource.error) ||
                          !routine.eligible ||
                          !routine.template
                        }
                        onClick={() =>
                          open({
                            kind: "complete",
                            routine: routine.routine_type
                          })
                        }
                        className="dashboard-btn-primary"
                      >
                        <Wrench size={14} aria-hidden="true" />
                        Record maintenance
                      </button>

                      {(routine.due || routine.warning) && (
                        <button
                          type="button"
                          disabled={
                            busy || Boolean(action) || Boolean(resource.error)
                          }
                          onClick={() =>
                            open({
                              kind: "snooze",
                              routine: routine.routine_type
                            })
                          }
                          className="dashboard-btn-secondary"
                        >
                          {routine.snoozed ? "Change snooze" : "Snooze"}
                        </button>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}

      {history && (
        <section className="space-y-4">
          <h2 className="text-[15px] font-semibold">Maintenance history</h2>

          {history.data.length === 0 && (
            <p className="text-[13px] text-dashboard-muted">
              No maintenance completions recorded.
            </p>
          )}

          {history.data.map((completion) => {
            const checks = checklistItems(completion.checklist_results);
            const passed = completion.result === "pass";

            return (
              <article
                key={completion.id}
                className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5"
              >
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-[13px] font-semibold">
                    {routineLabel(completion.routine_type)}
                  </h3>

                  <time
                    dateTime={completion.completed_at}
                    className="text-xs text-dashboard-muted"
                  >
                    {hardwareDate(completion.completed_at)}
                  </time>
                </header>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span
                    className={`
                      rounded-full px-2.5 py-1 text-xs font-medium
                      ${
                        passed
                          ? "bg-dashboard-green-soft text-dashboard-green"
                          : "bg-dashboard-red-soft text-dashboard-red"
                      }
                    `}
                  >
                    {passed
                      ? "Passed"
                      : completion.result === "fail"
                      ? "Failed"
                      : "Result not recorded"}
                  </span>

                  <span className="text-xs text-dashboard-muted">
                    At {hardwareHours(completion.operation_hours ?? undefined)}
                  </span>
                </div>

                {completion.notes && (
                  <p className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-6">
                    {completion.notes}
                  </p>
                )}

                {checks.length > 0 && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-xs font-medium text-dashboard-blue">
                      View checklist ·{" "}
                      {checks.filter((item) => item.passed).length}/
                      {checks.length} passed
                    </summary>

                    <ul className="mt-3 space-y-3 rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900">
                      {checks.map((check, index) => (
                        <li
                          key={index}
                          className="flex items-start justify-between gap-4 text-[13px]"
                        >
                          <span className="min-w-0 break-words">
                            {check.label}
                          </span>

                          <span
                            className={
                              check.passed
                                ? "shrink-0 text-dashboard-green"
                                : "shrink-0 text-dashboard-red"
                            }
                          >
                            {check.passed ? "Pass" : "Fail"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                {!passed && completion.result === "fail" && (
                  <p className="mt-3 text-xs leading-5 text-dashboard-muted">
                    The maintenance baseline was not advanced. If a device fault
                    was found, report it from the Repairs tab.
                  </p>
                )}

                <footer className="mt-5 flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-dashboard-hover text-xs font-semibold"
                  >
                    {(completion.completed_by_name || completion.completed_by)
                      .charAt(0)
                      .toUpperCase()}
                  </span>

                  <p className="text-[13px] font-medium">
                    {completion.completed_by_name ||
                      completion.completed_by_email ||
                      completion.completed_by}
                  </p>
                </footer>
              </article>
            );
          })}

          {history.has_more && (
            <p className="text-xs text-dashboard-muted">
              Showing the latest 100 completions. Earlier records remain saved.
            </p>
          )}
        </section>
      )}

      {action && status && (
        <HardwareMaintenanceModal
          key={`${action.kind}:${
            "routine" in action ? action.routine : "configuration"
          }`}
          action={action}
          status={status}
          deviceType={asset.device_type}
          busy={saving}
          error={error}
          onClose={() => {
            if (!lock.current) setAction(null);
          }}
          onSubmit={submit}
        />
      )}
    </div>
  );
}
