"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode
} from "react";

import Link from "next/link";
import toast from "react-hot-toast";

import {
  Archive,
  ClipboardCheck,
  History,
  Monitor,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Square
} from "lucide-react";

import HardwareActionModal, {
  type HardwareAction,
  type HardwareActionValues
} from "@/components/dashboard/hardware/HardwareActionModal";

import HardwareActivity from "@/components/dashboard/hardware/HardwareActivity";
import HardwareEditorModal from "@/components/dashboard/hardware/HardwareEditorModal";

import { useHardwareAsset } from "@/hooks/hardware/useHardwareAsset";
import { adminRequestError } from "@/hooks/useAdminResource";

import { hardwareService } from "@/services/hardware.service";
import { useAuthStore } from "@/store/auth.store";

import {
  hardwareDate,
  hardwareFormats,
  hardwareHours,
  hardwareStatus
} from "@/lib/hardware/hardware-display";
import HardwareRepairs from "@/components/dashboard/hardware/HardwareRepairs";
import HardwareMaintenance from "@/components/dashboard/hardware/HardwareMaintenance";

import { hardwareWarranty } from "@/lib/hardware/hardware-warranty";
type Tab = "overview" | "repairs" | "maintenance" | "activity";

type Modal = {
  scope: string;
  kind: "edit" | HardwareAction;
};

function Field({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-dashboard-muted">{label}</dt>
      <dd className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6">
        {children === null || children === undefined || children === ""
          ? "Not recorded"
          : children}
      </dd>
    </div>
  );
}

function Section({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface">
      <h2 className="border-b border-dashboard-border px-5 py-4 text-[15px] font-semibold">
        {title}
      </h2>
      <div className="p-5">{children}</div>
    </section>
  );
}

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "repairs", label: "Repairs" },
  { key: "maintenance", label: "Maintenance" },
  { key: "activity", label: "Activity & Comments" }
];

export default function HardwareDetailsContainer({
  assetId
}: {
  assetId: string;
}) {
  const {
    initialized,
    allowed,
    accountId,
    asset,
    loading,
    refreshing,
    error,
    activity,
    activityError,
    hours,
    hoursError,
    refresh
  } = useHardwareAsset(assetId);

  const id = useId();
  const scope = JSON.stringify([assetId, accountId]);

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [modal, setModal] = useState<Modal | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const mounted = useRef(false);
  const lock = useRef(false);
  const currentScope = useRef(scope);
  const tabButtons = useRef<Array<HTMLButtonElement | null>>([]);

  currentScope.current = scope;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const currentModal =
    modal?.scope === scope ? modal : null;

  const blocked = saving || refreshing;
  const modalOpen = Boolean(currentModal);

  function isCurrent(requestScope: string, actorId: string) {
    const user = useAuthStore.getState().user;

    return (
      mounted.current &&
      currentScope.current === requestScope &&
      user?.id === actorId &&
      Boolean(user.roles.includes("admin"))
    );
  }

  async function run(
    operation: () => Promise<unknown>,
    successMessage: string
  ): Promise<boolean> {
    const actor = useAuthStore.getState().user;
    const requestScope = scope;

    if (
      lock.current ||
      refreshing ||
      !actor?.roles.includes("admin")
    ) {
      return false;
    }

    lock.current = true;
    setSaving(true);
    setActionError(null);

    try {
      try {
        await operation();
      } catch (failure) {
        if (isCurrent(requestScope, actor.id)) {
          setActionError(
            adminRequestError(failure, "Could not save this action.")
          );
        }

        return false;
      }

      if (!isCurrent(requestScope, actor.id)) return false;

      toast.success(successMessage);

      let refreshed = false;

      try {
        refreshed = await refresh();
      } catch {
        // A saved action and a failed refresh are separate outcomes.
      }

      if (isCurrent(requestScope, actor.id) && !refreshed) {
        toast.error(
          "Changes saved, but equipment could not refresh. Reload the page."
        );
      }

      return isCurrent(requestScope, actor.id);
    } finally {
      lock.current = false;

      if (mounted.current) setSaving(false);
    }
  }

  function openAction(kind: Modal["kind"]) {
    if (blocked || modalOpen) return;

    setActionError(null);
    setModal({ scope, kind });
  }

  async function submitAction(values: HardwareActionValues) {
    if (!currentModal || currentModal.kind === "edit") return;

    const action = currentModal.kind;

    const saved = await run(
      () => {
        switch (action) {
          case "quick-check":
            return hardwareService.quickCheck(assetId, {
              checklist: values.checklist,
              notes: values.reason
            });

          case "install":
            return hardwareService.install(assetId, {
              location: values.location,
              reason: values.reason
            });

          case "remove":
            return hardwareService.removeFromSystem(assetId, values.reason);

          case "archive":
            return hardwareService.archive(assetId, values.reason);

          case "restore":
            return hardwareService.restore(assetId, values.reason);
          case "for-parts":
            return hardwareService.markForParts(assetId, values.reason);
        }
      },
      {
        "quick-check": "Quick-check recorded.",
        install: "Equipment installed.",
        remove: "Equipment removed from system.",
        archive: "Equipment archived.",
        restore: "Equipment restored.",
        "for-parts": "Equipment marked For Parts."
      }[action]
    );

    if (saved) setModal(null);
  }

  if (!initialized || (loading && !asset)) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading equipment…
      </p>
    );
  }

  if (!allowed) {
    return (
      <p role="alert" className="py-10 text-dashboard-muted">
        Administrator access is required.
      </p>
    );
  }

  if (!asset) {
    return (
      <section className="space-y-4 rounded-xl border border-dashboard-border bg-dashboard-surface p-5">
        <p role="alert" className="text-[13px] text-dashboard-red">
          {error || "Equipment could not be loaded."}
        </p>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void refresh()}
          className="dashboard-btn-secondary"
        >
          Try again
        </button>

        <Link
          href="/dashboard/admin/materials"
          className="block text-[13px] text-dashboard-blue hover:underline"
        >
          Back to equipment
        </Link>
      </section>
    );
  }

  const archived = Boolean(asset.archived_at);
  const appearance = hardwareStatus(asset.status);
  const formats = hardwareFormats(asset.supported_formats);
const warranty = hours
  ? hardwareWarranty(
      asset.warranty_start,
      asset.warranty_months,
      new Date(hours.server_now)
    )
  : null;
  const canCheck =
    !archived &&
    !asset.in_system_since &&
    ["unknown", "working"].includes(asset.status);

  const canInstall =
    !archived &&
    asset.status === "ready" &&
    !asset.in_system_since;

  const canRemove =
    !archived &&
    asset.status === "in_system" &&
    Boolean(asset.in_system_since);

  const canArchive =
    !archived &&
    asset.status !== "in_system" &&
    !asset.in_system_since;

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header>
        <Link
          href="/dashboard/admin/materials"
          className="text-[13px] text-dashboard-muted hover:underline"
        >
          ← Back to Hardware & Materials
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-dashboard-blue-soft text-dashboard-blue"
          >
            <Monitor size={24} strokeWidth={1.75} />
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="break-words text-2xl font-semibold">
              {asset.part_name}
            </h1>

            <p className="mt-1 text-[13px] text-dashboard-muted">
              {asset.device_type} · {asset.part_number}
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${appearance.className}`}
          >
            {appearance.label}
          </span>

          {archived && (
            <span className="rounded-full bg-dashboard-hover px-3 py-1 text-xs text-dashboard-muted">
              Archived
            </span>
          )}
        </div>

     <div className="mt-5 flex flex-wrap gap-3">
  <button
    type="button"
    disabled={blocked || modalOpen}
    onClick={() => void refresh()}
    className="dashboard-btn-secondary"
  >
    <RefreshCw
      size={15}
      aria-hidden="true"
      className={refreshing ? "animate-spin" : ""}
    />
    Refresh
  </button>

  {!archived && (
    <button
      type="button"
      disabled={blocked || modalOpen}
      onClick={() => openAction("edit")}
      className="dashboard-btn-secondary"
    >
      <Pencil size={15} aria-hidden="true" />
      Edit equipment
    </button>
  )}

  {canCheck && (
    <button
      type="button"
      disabled={blocked || modalOpen}
      onClick={() => openAction("quick-check")}
      className="dashboard-btn-primary"
    >
      <ClipboardCheck size={15} aria-hidden="true" />
      Quick-check
    </button>
  )}

  {canInstall && (
    <button
      type="button"
      disabled={blocked || modalOpen}
      onClick={() => openAction("install")}
      className="dashboard-btn-primary"
    >
      <Play size={15} aria-hidden="true" />
      Install equipment
    </button>
  )}

  {canRemove && (
    <button
      type="button"
      disabled={blocked || modalOpen}
      onClick={() => openAction("remove")}
      className="dashboard-btn-secondary"
    >
      <Square size={15} aria-hidden="true" />
      Remove from system
    </button>
  )}

  {!archived &&
    asset.status === "damaged" &&
    !asset.in_system_since && (
      <button
        type="button"
        disabled={blocked || modalOpen}
        onClick={() => openAction("for-parts")}
        className="dashboard-btn-secondary text-dashboard-orange"
      >
        Mark For Parts
      </button>
    )}

  {canArchive && (
    <button
      type="button"
      disabled={blocked || modalOpen}
      onClick={() => openAction("archive")}
      className="dashboard-btn-secondary"
    >
      <Archive size={15} aria-hidden="true" />
      Archive
    </button>
  )}

  {archived && (
    <button
      type="button"
      disabled={blocked || modalOpen}
      onClick={() => openAction("restore")}
      className="dashboard-btn-primary"
    >
      <RotateCcw size={15} aria-hidden="true" />
      Restore equipment
    </button>
  )}
</div>
</header>

      {(error || actionError) && (
        <p
          role="alert"
          className="rounded-lg border border-dashboard-border p-4 text-[13px] text-dashboard-red"
        >
          {error || actionError}
        </p>
      )}

      {archived && (
        <div className="rounded-lg bg-[#F3F6F4] p-4 text-[13px] leading-6 dark:bg-slate-900">
          <p>This equipment is archived and read-only.</p>

          {asset.archive_reason && (
            <p className="mt-1 whitespace-pre-wrap break-words text-dashboard-muted">
              {asset.archive_reason}
            </p>
          )}
        </div>
      )}

      <div className="space-y-5">
        <div
          role="tablist"
          aria-label="Equipment details"
          className="grid grid-cols-2 gap-1 rounded-lg bg-dashboard-hover p-1.5 sm:grid-cols-4"
        >
          {TABS.map((tab, index) => {
            const selected = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                ref={(element) => {
                  tabButtons.current[index] = element;
                }}
                id={`${id}-${tab.key}-tab`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${id}-${tab.key}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.key)}
                onKeyDown={(event) => {
                  let target: number;

                  if (event.key === "ArrowRight") {
                    target = (index + 1) % TABS.length;
                  } else if (event.key === "ArrowLeft") {
                    target = (index - 1 + TABS.length) % TABS.length;
                  } else if (event.key === "Home") {
                    target = 0;
                  } else if (event.key === "End") {
                    target = TABS.length - 1;
                  } else {
                    return;
                  }

                  event.preventDefault();
                  setActiveTab(TABS[target].key);
                  tabButtons.current[target]?.focus();
                }}
                className={`
                  inline-flex min-h-10 items-center justify-center
                  gap-2 rounded-md px-3 py-2 text-[13px] font-medium
                  focus-visible:outline-2
                  focus-visible:outline-dashboard-focus
                  ${
                    selected
                      ? "bg-dashboard-surface text-dashboard-text shadow-sm"
                      : "text-dashboard-muted hover:text-dashboard-text"
                  }
                `}
              >
                {tab.key === "overview" ? (
                  <Monitor size={15} aria-hidden="true" />
                ) : (
                  <History size={15} aria-hidden="true" />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          id={`${id}-overview-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-overview-tab`}
          hidden={activeTab !== "overview"}
          tabIndex={0}
          className="space-y-5 rounded-lg focus-visible:outline-2 focus-visible:outline-dashboard-focus"
        >
          <Section title="Equipment information">
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Equipment name">{asset.part_name}</Field>
              <Field label="Manufacturer">{asset.manufacturer}</Field>
              <Field label="Device type">{asset.device_type}</Field>
              <Field label="Device subtype">{asset.device_kind}</Field>
              <Field label="Model / part number">{asset.part_number}</Field>
              <Field label="Serial number">{asset.serial_number}</Field>
              <Field label="Barcode">{asset.barcode}</Field>
              <Field label="Location">{asset.location}</Field>
              <Field label="Condition">{asset.condition}</Field>
              <Field label="Supported formats">{formats.join(", ")}</Field>
              <Field label="Created by">{asset.created_by}</Field>
              <Field label="Created">{hardwareDate(asset.created_at)}</Field>
              <Field label="Last updated">
                {hardwareDate(asset.updated_at)}
              </Field>
              <Field label="Internal asset ID">{asset.id}</Field>
            </dl>
          </Section>

          <Section title="Operation hours">
            {hoursError && (
              <p role="alert" className="mb-4 text-[13px] text-dashboard-red">
                {hoursError}
              </p>
            )}

            <dl className="grid gap-5 sm:grid-cols-3">
              <Field label="Total at last refresh">
                {hardwareHours(hours?.operation_hours_total)}
              </Field>

              <Field label="Counter">
                {hours
                  ? hours.counting
                    ? "Counting"
                    : "Stopped"
                  : "Unavailable"}
              </Field>

              <Field label="Installed since">
                {hardwareDate(hours?.in_system_since)}
              </Field>
            </dl>

            <p className="mt-4 text-xs leading-6 text-dashboard-muted">
              Hours measure installed time, including overnight. Refresh to
              update the displayed total.
            </p>
          </Section>

          <Section title="Warranty">
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Warranty start">
                {hardwareDate(asset.warranty_start, true)}
              </Field>

              <Field label="Warranty duration">
                {asset.warranty_months === null
                  ? null
                  : `${asset.warranty_months} months`}
              </Field>

              <Field label="Expiry date">
                {warranty?.expiresOn
                  ? hardwareDate(warranty.expiresOn, true)
                  : "Not available"}
              </Field>

              <Field label="Coverage">
                {warranty ? (
                  <span
                    className={`
            inline-flex rounded-full px-2.5 py-1
            text-xs font-medium ${warranty.className}
          `}
                  >
                    {warranty.label}
                  </span>
                ) : (
                  "Unavailable — refresh equipment"
                )}
              </Field>
            </dl>

            {warranty?.state === "active" && (
              <p className="mt-4 text-xs text-dashboard-muted">
                {warranty.daysRemaining} days remaining.
              </p>
            )}
          </Section>

          <Section title="Device notes">
            <p className="whitespace-pre-wrap break-words rounded-lg bg-[#F3F6F4] p-4 text-[13px] leading-6 dark:bg-slate-900">
              {asset.note || "No notes recorded."}
            </p>
          </Section>
        </div>
        <div
          id={`${id}-repairs-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-repairs-tab`}
          hidden={activeTab !== "repairs"}
          tabIndex={0}
          className="space-y-5 rounded-lg focus-visible:outline-2 focus-visible:outline-dashboard-focus"
        >
          {activeTab === "repairs" && (
            <HardwareRepairs
              key={scope}
              asset={asset}
              projectBusy={blocked || modalOpen}
              onUpdated={refresh}
            />
          )}
        </div>
        <div
          id={`${id}-maintenance-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-maintenance-tab`}
          hidden={activeTab !== "maintenance"}
          tabIndex={0}
          className="space-y-5 rounded-lg focus-visible:outline-2 focus-visible:outline-dashboard-focus"
        >
          {activeTab === "maintenance" && (
            <HardwareMaintenance
              key={scope}
              asset={asset}
              pageBusy={blocked || modalOpen}
              onUpdated={refresh}
            />
          )}
        </div>
        <div
          id={`${id}-activity-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-activity-tab`}
          hidden={activeTab !== "activity"}
          tabIndex={0}
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-dashboard-focus"
        >
          <HardwareActivity
            key={scope}
            activity={activity}
            error={activityError}
            disabled={blocked || modalOpen}
            readOnly={archived}
            onComment={(text) =>
              run(
                () => hardwareService.addComment(assetId, text),
                "Comment added."
              )
            }
          />
        </div>
      </div>

      {currentModal?.kind === "edit" && (
        <HardwareEditorModal
          key={`${scope}:edit`}
          asset={asset}
          onClose={() => setModal(null)}
          onSaved={refresh}
        />
      )}

      {currentModal && currentModal.kind !== "edit" && (
        <HardwareActionModal
          key={`${scope}:${currentModal.kind}`}
          asset={asset}
          action={currentModal.kind}
          busy={saving}
          error={actionError}
          onClose={() => {
            if (!lock.current) {
              setModal(null);
              setActionError(null);
            }
          }}
          onSubmit={submitAction}
        />
      )}
    </section>
  );
}