"use client";

import { useState } from "react";
import Link from "next/link";

import { ChevronDown, Monitor, Pencil, Plus, RefreshCw } from "lucide-react";

import HardwareEditorModal from "@/components/dashboard/hardware/HardwareEditorModal";

import { hardwareInput } from "@/components/dashboard/hardware/HardwarePrimitives";
import { useHardwareAssets } from "@/hooks/hardware/useHardwareAssets";

import {
  HARDWARE_STATUSES,
  hardwareStatus
} from "@/lib/hardware/hardware-display";

import type { HardwareAsset } from "@/types/hardware";

type EditorState = {
  accountId: string;
  asset?: HardwareAsset;
};

export default function HardwareContainer() {
  const {
    initialized,
    allowed,
    accountId,
    assets,
    total,
    totalPages,
    page,
    limit,
    loading,
    refreshing,
    searching,
    error,
    refresh,
    status,
    setStatus,
    deviceType,
    setDeviceType,
    scope,
    setScope,
    setPage,
    warranty,
    setWarranty
  } = useHardwareAssets();

  const [editor, setEditor] = useState<EditorState | null>(null);

  const currentEditor =
    allowed && editor?.accountId === accountId ? editor : null;

  const pending = loading || refreshing || searching;
  const blocked = pending || Boolean(currentEditor);

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  if (!initialized) {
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

  function openEditor(asset?: HardwareAsset) {
    if (!accountId || blocked) return;

    setEditor({ accountId, asset });
  }

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="
              flex size-11 shrink-0 items-center justify-center
              rounded-xl bg-dashboard-blue-soft text-dashboard-blue
            "
          >
            <Monitor size={22} strokeWidth={1.75} />
          </span>

          <div>
            <h1 className="text-2xl font-semibold">Hardware & Materials</h1>

            <p className="mt-1 text-[13px] text-dashboard-muted">
              Manage studio equipment. Search by name, model, serial, barcode,
              or location using the top bar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={blocked}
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

          <button
            type="button"
            disabled={blocked}
            onClick={() => openEditor()}
            className="dashboard-btn-primary"
          >
            <Plus size={16} aria-hidden="true" />
            Add equipment
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">Status</span>

          <div className="relative">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={`${hardwareInput} appearance-none pr-10`}
            >
              <option value="">All statuses</option>

              {HARDWARE_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}

              <option value="working">Legacy — needs initial check</option>
            </select>

            <ChevronDown
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-dashboard-muted"
            />
          </div>
        </label>

        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">
            Device type — exact match
          </span>

          <input
            value={deviceType}
            onChange={(event) => setDeviceType(event.target.value)}
            placeholder="For example, VTR"
            className={hardwareInput}
          />
        </label>
        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">Warranty</span>

          <div className="relative">
            <select
              value={warranty}
              onChange={(event) =>
                setWarranty(
                  event.target.value as
                    | ""
                    | "not_configured"
                    | "not_started"
                    | "active"
                    | "expired"
                )
              }
              className={`${hardwareInput} appearance-none pr-10`}
            >
              <option value="">All warranties</option>
              <option value="not_configured">Not configured</option>
              <option value="not_started">Not started</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
            </select>

            <ChevronDown
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-dashboard-muted"
            />
          </div>
        </label>
        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">Inventory</span>

          <div className="relative">
            <select
              value={scope}
              onChange={(event) =>
                setScope(event.target.value as "active" | "archived" | "all")
              }
              className={`${hardwareInput} appearance-none pr-10`}
            >
              <option value="active">Active equipment</option>
              <option value="archived">Archived equipment</option>
              <option value="all">All equipment</option>
            </select>

            <ChevronDown
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-dashboard-muted"
            />
          </div>
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashboard-border bg-dashboard-surface p-4"
        >
          <p className="text-[13px] text-dashboard-red">{error}</p>

          <button
            type="button"
            disabled={blocked}
            onClick={() => void refresh()}
            className="dashboard-btn-secondary"
          >
            Try again
          </button>
        </div>
      )}

      <div
        aria-busy={pending}
        className="overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <caption className="sr-only">Studio equipment inventory</caption>

            <thead className="bg-[#F3F6F4] text-dashboard-muted dark:bg-slate-800">
              <tr>
                {[
                  "Equipment",
                  "Type",
                  "Model / serial",
                  "Location",
                  "Status",
                  "Actions"
                ].map((label) => (
                  <th key={label} scope="col" className="px-5 py-4 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading || searching ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-dashboard-muted"
                  >
                    Loading equipment…
                  </td>
                </tr>
              ) : assets.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-dashboard-muted"
                  >
                    {error
                      ? "Equipment could not be loaded."
                      : "No equipment matches your search."}
                  </td>
                </tr>
              ) : (
                assets.map((asset) => {
                  const appearance = hardwareStatus(asset.status);

                  return (
                    <tr
                      key={asset.id}
                      className="border-t border-dashboard-border transition-colors hover:bg-dashboard-hover"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">{asset.part_name}</p>

                        <p className="mt-1 text-xs text-dashboard-muted">
                          {asset.manufacturer || "Manufacturer not recorded"}
                        </p>
                      </td>

                      <td className="px-5 py-4">{asset.device_type}</td>

                      <td className="px-5 py-4">
                        <p>{asset.part_number}</p>

                        <p className="mt-1 text-xs text-dashboard-muted">
                          {asset.serial_number}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {asset.location || "Not recorded"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${appearance.className}`}
                          >
                            {appearance.label}
                          </span>

                          {asset.archived_at && (
                            <span className="rounded-full bg-dashboard-hover px-2.5 py-1 text-xs text-dashboard-muted">
                              Archived
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-between gap-5">
                          <Link
                            href={`/dashboard/admin/materials/${encodeURIComponent(
                              asset.id
                            )}`}
                            className="
                              whitespace-nowrap rounded text-xs font-medium
                              text-dashboard-blue hover:underline
                              focus-visible:outline-2
                              focus-visible:outline-dashboard-focus
                            "
                          >
                            Open details
                          </Link>

                          {!asset.archived_at && (
                            <button
                              type="button"
                              disabled={blocked}
                              onClick={() => openEditor(asset)}
                              aria-label={`Edit ${asset.part_name}`}
                              className="
                                inline-flex size-9 shrink-0 items-center
                                justify-center rounded-lg text-dashboard-muted
                                hover:bg-dashboard-hover hover:text-dashboard-blue
                                focus-visible:outline-2
                                focus-visible:outline-dashboard-focus
                                disabled:opacity-40
                              "
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashboard-border p-5 text-[13px]">
          <p className="text-dashboard-muted">
            Showing {start}–{end} of {total}
          </p>

          <nav
            aria-label="Equipment pagination"
            className="flex items-center gap-3"
          >
            <button
              type="button"
              disabled={blocked || Boolean(error) || page <= 1}
              onClick={() => setPage(page - 1)}
              className="dashboard-btn-secondary"
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={blocked || Boolean(error) || page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="dashboard-btn-secondary"
            >
              Next
            </button>
          </nav>
        </footer>
      </div>

      {currentEditor && (
        <HardwareEditorModal
          key={`${currentEditor.accountId}:${currentEditor.asset?.id ?? "new"}`}
          asset={currentEditor.asset}
          onClose={() => setEditor(null)}
          onSaved={refresh}
        />
      )}
    </section>
  );
}
