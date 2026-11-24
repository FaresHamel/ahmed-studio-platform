"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, RefreshCw, Wrench } from "lucide-react";
import toast from "react-hot-toast";

import { adminRequestError, useAdminResource } from "@/hooks/useAdminResource";

import { useAuthStore } from "@/store/auth.store";
import { hardwareRepairsService } from "@/services/hardware-repairs.service";
import { hardwareDate } from "@/lib/hardware/hardware-display";

import type { HardwareAsset } from "@/types/hardware";
import type { HardwareRepairDetails } from "@/types/hardware-repairs";

import HardwareRepairModal, {
  type RepairAction,
  type RepairFormValues
} from "./HardwareRepairModal";

interface Props {
  asset: HardwareAsset;
  projectBusy: boolean;
  onUpdated: () => Promise<boolean>;
}

interface Selection {
  ticketId: string;
  action: RepairAction;
  checkId?: string;
}

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "Repair in progress",
  awaiting_test: "Awaiting site test",
  closed: "Closed"
};

export default function HardwareRepairs({
  asset,
  projectBusy,
  onUpdated
}: Props) {
  const accountId = useAuthStore((state) => state.user?.id);

  const loader = useCallback(
    (signal: AbortSignal) => hardwareRepairsService.list(asset.id, signal),
    [asset.id]
  );

  const resource = useAdminResource(`hardware-repairs:${asset.id}`, loader);

  const [selectedId, setSelectedId] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);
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

  const tickets = resource.data ?? [];
  const unresolved = tickets.some(
    (ticket) => ticket.status !== "closed" || !ticket.closed_at
  );

  const busy = saving || projectBusy || resource.refreshing;
  const readOnly = Boolean(asset.archived_at);

  function open(action: RepairAction, ticketId = "", checkId?: string) {
    if (busy || readOnly) return;
    setError(null);
    setSelection({ action, ticketId, checkId });
  }

  async function submit(values: RepairFormValues) {
    const actor = useAuthStore.getState().user;

    if (
      !selection ||
      lock.current ||
      projectBusy ||
      !actor?.roles.includes("admin")
    ) {
      return;
    }

    lock.current = true;
    setSaving(true);
    setError(null);

    function isCurrent() {
      const user = useAuthStore.getState().user;

      return (
        mounted.current &&
        user?.id === actor!.id &&
        Boolean(user.roles.includes("admin"))
      );
    }

    try {
      try {
        const { action, ticketId, checkId } = selection;

        switch (action) {
          case "report":
            await hardwareRepairsService.report(asset.id, values.text);
            break;

          case "start":
            await hardwareRepairsService.start(asset.id, ticketId, values.text);
            break;

          case "record":
            await hardwareRepairsService.record(asset.id, ticketId, {
              fix_note: values.text,
              repair_shop: values.shop,
              repaired_at: values.repairedAt,
              parts_used: values.parts,
              ...(values.cost !== undefined
                ? { repair_cost: values.cost }
                : {}),
              ...(values.currency ? { repair_currency: values.currency } : {})
            });
            break;

          case "schedule":
            await hardwareRepairsService.schedule(asset.id, ticketId, {
              location: values.location,
              scheduled_start: values.start,
              scheduled_end: values.end
            });
            break;

          case "start-test":
            if (!checkId) throw new Error("Select a site test.");

            await hardwareRepairsService.startTest(asset.id, ticketId, checkId);
            break;

          case "complete-test":
            if (!checkId) throw new Error("Select a site test.");

            await hardwareRepairsService.completeTest(
              asset.id,
              ticketId,
              checkId,
              {
                result: values.result,
                checklist: values.checklist,
                notes: values.text
              }
            );
            break;
        }
      } catch (failure) {
        if (isCurrent()) {
          setError(
            adminRequestError(failure, "Could not save the repair action.")
          );
        }
        return;
      }

      if (!isCurrent()) return;

      toast.success("Repair action saved.");
      setSelection(null);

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
          "Action saved, but some information could not refresh. Reload the page."
        );
      }

      // Remount selected details after a successful action.
      if (isCurrent()) {
        setSelectedId("");
      }
    } finally {
      lock.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  const canReport =
    !readOnly &&
    !unresolved &&
    ["unknown", "working", "ready", "in_system", "damaged"].includes(
      asset.status
    );

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold">Repairs & Site Tests</h2>
          <p className="mt-1 text-xs text-dashboard-muted">
            Repair tickets linked to this equipment.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            disabled={busy || Boolean(selection)}
            onClick={() => void resource.refresh()}
            className="dashboard-btn-secondary"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>

          {canReport && (
            <button
              type="button"
              disabled={busy || resource.loading || Boolean(resource.error)}
              onClick={() => open("report")}
              className="dashboard-btn-primary"
            >
              <Plus size={15} aria-hidden="true" />
              Report fault
            </button>
          )}
        </div>
      </header>

      {resource.error && (
        <p role="alert" className="text-[13px] text-dashboard-red">
          {resource.error}
        </p>
      )}

      {resource.loading ? (
        <p role="status" className="text-[13px] text-dashboard-muted">
          Loading repairs…
        </p>
      ) : tickets.length === 0 && !resource.error ? (
        <p className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5 text-[13px] text-dashboard-muted">
          No repair tickets recorded.
        </p>
      ) : (
        tickets.map((ticket) => (
          <article
            key={ticket.id}
            className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5"
          >
            <header className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold">
                <Wrench size={15} className="text-dashboard-orange" />
                {STATUS_LABELS[ticket.status] ?? ticket.status}
              </span>

              <time
                dateTime={ticket.created_at}
                className="text-xs text-dashboard-muted"
              >
                {hardwareDate(ticket.created_at)}
              </time>
            </header>

            <p className="mt-3 whitespace-pre-wrap break-words text-[13px] leading-6">
              {ticket.complaint}
            </p>

            <p className="mt-3 text-xs text-dashboard-muted">
              Reported by {ticket.created_by}
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setSelectedId((previous) =>
                  previous === ticket.id ? "" : ticket.id
                )
              }
              aria-expanded={selectedId === ticket.id}
              className="mt-4 text-xs font-medium text-dashboard-blue hover:underline"
            >
              {selectedId === ticket.id
                ? "Hide details"
                : "Open repair details"}
            </button>

            {selectedId === ticket.id && (
              <RepairDetails
                key={`${ticket.id}:${ticket.updated_at}`}
                assetId={asset.id}
                ticketId={ticket.id}
                busy={busy || Boolean(selection)}
                readOnly={readOnly}
                onAction={open}
              />
            )}
          </article>
        ))
      )}

      {tickets.length === 100 && (
        <p className="text-xs text-dashboard-muted">
          Showing up to 100 recent repair tickets.
        </p>
      )}

      {selection && (
        <HardwareRepairModal
          key={`${accountId}:${selection.action}:${selection.ticketId}:${
            selection.checkId ?? ""
          }`}
          action={selection.action}
          busy={saving}
          error={error}
          onClose={() => {
            if (!lock.current) setSelection(null);
          }}
          onSubmit={submit}
        />
      )}
    </section>
  );
}

function RepairDetails({
  assetId,
  ticketId,
  busy,
  readOnly,
  onAction
}: {
  assetId: string;
  ticketId: string;
  busy: boolean;
  readOnly: boolean;
  onAction: (action: RepairAction, ticketId: string, checkId?: string) => void;
}) {
  const loader = useCallback(
    (signal: AbortSignal) =>
      hardwareRepairsService.get(assetId, ticketId, signal),
    [assetId, ticketId]
  );

  const resource = useAdminResource(
    `hardware-repair:${assetId}:${ticketId}`,
    loader
  );

  const ticket: HardwareRepairDetails | undefined = resource.data;
  const activeTest = ticket?.hardware_checks.find((check) =>
    ["scheduled", "in_progress"].includes(check.status)
  );

  if (resource.error) {
    return (
      <div className="mt-4 space-y-3">
        <p role="alert" className="text-[13px] text-dashboard-red">
          {resource.error}
        </p>
        <button
          type="button"
          disabled={resource.refreshing}
          onClick={() => void resource.refresh()}
          className="dashboard-btn-secondary"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!ticket) {
    return (
      <p role="status" className="mt-4 text-xs text-dashboard-muted">
        Loading repair details…
      </p>
    );
  }

  const parts = Array.isArray(ticket.parts_used)
    ? ticket.parts_used.filter(
        (value): value is string => typeof value === "string"
      )
    : [];

  const disabled = busy || resource.refreshing;

  return (
    <div className="mt-5 space-y-4 border-t border-dashboard-border pt-4">
      <dl className="grid gap-4 rounded-lg bg-[#F3F6F4] p-4 text-[13px] sm:grid-cols-2 dark:bg-slate-900">
        {[
          ["Repair shop", ticket.repair_shop],
          ["Repair started", hardwareDate(ticket.repair_started_at)],
          ["Repair completed", hardwareDate(ticket.repaired_at)],
          ["Recorded by", ticket.repaired_by_name],
          ["Parts used", parts.join(", ")],
          [
            "Cost",
            ticket.repair_cost === null
              ? null
              : `${ticket.repair_cost} ${ticket.repair_currency ?? ""}`
          ]
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-dashboard-muted">{label}</dt>
            <dd className="mt-1 break-words">{value || "Not recorded"}</dd>
          </div>
        ))}
      </dl>

      {ticket.fix_note && (
        <p className="whitespace-pre-wrap break-words text-[13px] leading-6">
          {ticket.fix_note}
        </p>
      )}

      {!readOnly && (
        <div className="flex flex-wrap gap-3">
          {ticket.status === "open" && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAction("start", ticket.id)}
              className="dashboard-btn-primary"
            >
              Start repair
            </button>
          )}

          {ticket.status === "in_progress" && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAction("record", ticket.id)}
              className="dashboard-btn-primary"
            >
              Record completed repair
            </button>
          )}

          {ticket.status === "awaiting_test" && !activeTest && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAction("schedule", ticket.id)}
              className="dashboard-btn-primary"
            >
              Schedule site test
            </button>
          )}
        </div>
      )}

      {ticket.hardware_checks.map((check) => (
        <section
          key={check.id}
          className="space-y-3 rounded-lg border border-dashboard-border p-4"
        >
          <h3 className="text-[13px] font-semibold">
            Site test · {check.status.replace(/_/g, " ")}
          </h3>

          <p className="text-xs leading-6 text-dashboard-muted">
            {check.location || "Location not recorded"}
            <br />
            {hardwareDate(check.scheduled_start)}
            {" → "}
            {hardwareDate(check.scheduled_end)}
          </p>

          {check.result && (
            <p
              className={`text-[13px] font-medium ${
                check.result === "pass"
                  ? "text-dashboard-green"
                  : "text-dashboard-red"
              }`}
            >
              {check.result === "pass" ? "Passed" : "Failed"}
            </p>
          )}

          {check.notes && (
            <p className="whitespace-pre-wrap break-words text-[13px] leading-6">
              {check.notes}
            </p>
          )}

          {Array.isArray(check.checklist_results) && (
            <ul className="space-y-2">
              {check.checklist_results.map((value, index) => {
                if (!value || typeof value !== "object") return null;

                const item = value as {
                  label?: unknown;
                  passed?: unknown;
                };

                return (
                  <li
                    key={index}
                    className="flex justify-between gap-3 text-xs"
                  >
                    <span>
                      {typeof item.label === "string" ? item.label : "Check"}
                    </span>
                    <span>{item.passed === true ? "Pass" : "Fail"}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {!readOnly && ticket.status === "awaiting_test" && (
            <>
              {check.status === "scheduled" && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onAction("start-test", ticket.id, check.id)}
                  className="dashboard-btn-secondary"
                >
                  Start site test
                </button>
              )}

              {check.status === "in_progress" && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onAction("complete-test", ticket.id, check.id)}
                  className="dashboard-btn-primary"
                >
                  Complete site test
                </button>
              )}
            </>
          )}
        </section>
      ))}
    </div>
  );
}
