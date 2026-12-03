"use client";

import { ChevronDown, Clock, RefreshCw } from "lucide-react";

import RecentActivityCard from "@/components/dashboard/recent/RecentActivityCard";
import { useRecent } from "@/hooks/recent/useRecent";

import type { RecentModule } from "@/types/recent";

const inputClass = "dashboard-input min-h-10 w-full px-3 py-2 text-[13px]";

export default function RecentContainer() {
  const recent = useRecent();

  if (!recent.initialized) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading activity…
      </p>
    );
  }

  if (!recent.allowed) {
    return (
      <p role="alert" className="py-10 text-dashboard-muted">
        Administrator access is required.
      </p>
    );
  }

  const pending = recent.loading || recent.refreshing || recent.searching;

  const start = recent.total === 0 ? 0 : (recent.page - 1) * recent.limit + 1;

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-dashboard-blue-soft text-dashboard-blue"
          >
            <Clock size={22} strokeWidth={1.75} />
          </span>

          <div>
            <h1 className="text-2xl font-semibold">Recent activity</h1>

            <p className="mt-1 text-[13px] text-dashboard-muted">
              Search by record ID, account name/email, or action using the top
              bar.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={pending}
          onClick={() => void recent.refresh()}
          className="dashboard-btn-secondary"
        >
          <RefreshCw
            size={15}
            aria-hidden="true"
            className={recent.refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">Module</span>

          <div className="relative">
            <select
              value={recent.module}
              onChange={(event) =>
                recent.setModule(event.target.value as RecentModule | "")
              }
              className={`${inputClass} appearance-none pr-10`}
            >
              <option value="">All modules</option>

              {recent.filters?.modules.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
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

        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">Action</span>

          <div className="relative">
            <select
              value={recent.action}
              onChange={(event) => recent.setAction(event.target.value)}
              className={`${inputClass} appearance-none pr-10`}
            >
              <option value="">All actions</option>

              {recent.filters?.actions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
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

        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">
            From date — UTC
          </span>

          <input
            type="date"
            value={recent.from}
            max={recent.to || undefined}
            onChange={(event) => recent.setFrom(event.target.value)}
            className={inputClass}
          />
        </label>

        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">
            Through date — UTC
          </span>

          <input
            type="date"
            value={recent.to}
            min={recent.from || undefined}
            onChange={(event) => recent.setTo(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-dashboard-muted">
          Dates on cards use your device’s timezone. Date filters use UTC days.
        </p>

        <button
          type="button"
          onClick={recent.clearFilters}
          className="text-xs font-medium text-dashboard-blue hover:underline"
        >
          Clear filters
        </button>
      </div>

      {recent.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashboard-border bg-dashboard-surface p-4"
        >
          <p className="text-[13px] text-dashboard-red">{recent.error}</p>

          <button
            type="button"
            disabled={pending}
            onClick={() => void recent.refresh()}
            className="dashboard-btn-secondary"
          >
            Try again
          </button>
        </div>
      )}

      <div aria-busy={pending} className="space-y-4">
        {recent.loading || recent.searching ? (
          <p role="status" className="py-10 text-center text-dashboard-muted">
            Loading activity…
          </p>
        ) : recent.events.length === 0 && !recent.error ? (
          <div className="rounded-xl border border-dashboard-border bg-dashboard-surface p-10 text-center">
            <p className="text-[13px] font-medium">
              No activity matches your selection.
            </p>
          </div>
        ) : (
          recent.events.map((event) => (
            <RecentActivityCard key={event.id} event={event} />
          ))
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <p className="text-dashboard-muted">
          Showing {start}–{Math.min(recent.page * recent.limit, recent.total)}{" "}
          of {recent.total}
        </p>

        <nav
          aria-label="Recent activity pagination"
          className="flex items-center gap-3"
        >
          <button
            type="button"
            disabled={pending || Boolean(recent.error) || recent.page <= 1}
            onClick={() => recent.setPage(recent.page - 1)}
            className="dashboard-btn-secondary"
          >
            Previous
          </button>

          <span>
            Page {recent.page} of {recent.totalPages}
          </span>

          <button
            type="button"
            disabled={
              pending ||
              Boolean(recent.error) ||
              recent.page >= recent.totalPages
            }
            onClick={() => recent.setPage(recent.page + 1)}
            className="dashboard-btn-secondary"
          >
            Next
          </button>
        </nav>
      </footer>
    </section>
  );
}
