import Link from "next/link";
import { ArrowUpRight, History } from "lucide-react";

import type { RecentChange, RecentEntry, RecentModule } from "@/types/recent";

const COLORS: Record<RecentModule, string> = {
  users: "bg-dashboard-blue-soft text-dashboard-blue",
  customers: "bg-dashboard-purple-soft text-dashboard-purple",
  individual: "bg-dashboard-orange-soft text-dashboard-orange",
  pov: "bg-dashboard-blue-soft text-dashboard-blue",
  tasks: "bg-dashboard-amber-soft text-dashboard-amber",
  documents: "bg-dashboard-purple-soft text-dashboard-purple",
  hardware: "bg-dashboard-green-soft text-dashboard-green",
  tickets: "bg-dashboard-red-soft text-dashboard-red"
};

function dateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function changeValue(value: string | null, kind: RecentChange["kind"]) {
  if (value === null) return "Not recorded";

  if (kind === "date") {
    // Date-only values must not shift to a different calendar day.
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const date = new Date(`${value}T00:00:00.000Z`);

      return Number.isNaN(date.getTime())
        ? value
        : new Intl.DateTimeFormat("en-GB", {
            dateStyle: "medium",
            timeZone: "UTC"
          }).format(date);
    }

    return dateTime(value);
  }

  return value;
}

export default function RecentActivityCard({ event }: { event: RecentEntry }) {
  return (
    <article className="min-w-0 rounded-xl border border-dashboard-border bg-dashboard-surface p-5">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={`
              flex size-10 shrink-0 items-center justify-center
              rounded-full ${COLORS[event.module]}
            `}
          >
            <History size={17} />
          </span>

          <div>
            <p className="text-xs font-medium">{event.module_label}</p>

            <p className="mt-1 text-xs text-dashboard-muted">
              {event.entity_label}
            </p>
          </div>
        </div>

        <time
          dateTime={event.at}
          className="text-right text-xs leading-5 text-dashboard-muted"
        >
          {dateTime(event.at)}
        </time>
      </header>

      <h2 className="mt-4 text-[15px] font-semibold">{event.action_label}</h2>

      <p className="mt-2 break-words text-[13px] font-medium">{event.title}</p>

      {event.title !== event.entity_id && (
        <p className="mt-1 break-all text-xs text-dashboard-muted">
          {event.entity_id}
        </p>
      )}

      {event.description && (
        <p className="mt-4 whitespace-pre-wrap break-words rounded-lg bg-[#F3F6F4] p-4 text-[13px] leading-6 dark:bg-slate-900">
          {event.description}
        </p>
      )}

      {event.changes.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-xs font-medium text-dashboard-blue">
            View recorded changes
          </summary>

          <div className="mt-3 overflow-hidden rounded-lg border border-dashboard-border">
            <div
              aria-hidden="true"
              className="
                hidden grid-cols-3 gap-4 bg-[#F3F6F4]
                px-4 py-3 text-xs font-medium
                text-dashboard-muted sm:grid dark:bg-slate-900
              "
            >
              <span>Field</span>
              <span>Before action</span>
              <span>After action</span>
            </div>

            <dl className="divide-y divide-dashboard-border">
              {event.changes.map((change, index) => (
                <div
                  key={`${change.field}:${index}`}
                  className="grid gap-3 p-4 sm:grid-cols-3 sm:gap-4"
                >
                  <dt className="text-[13px] font-medium">{change.field}</dt>

                  <dd className="min-w-0">
                    <span className="mb-1 block text-[11px] text-dashboard-muted sm:sr-only">
                      Before action
                    </span>

                    <span className="block whitespace-pre-wrap break-words text-[13px] leading-6 text-dashboard-muted">
                      {changeValue(change.before, change.kind)}
                    </span>
                  </dd>

                  <dd className="min-w-0">
                    <span className="mb-1 block text-[11px] text-dashboard-muted sm:sr-only">
                      After action
                    </span>

                    <span className="block whitespace-pre-wrap break-words text-[13px] leading-6">
                      {changeValue(change.after, change.kind)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </details>
      )}

      <footer className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-dashboard-hover text-xs font-semibold"
          >
            {event.author_name.charAt(0).toUpperCase()}
          </span>

          <p className="break-words text-[13px] font-medium">
            {event.author_name}
          </p>
        </div>

        {event.href ? (
          <Link
            href={event.href}
            className="
              inline-flex items-center gap-1 rounded
              text-xs font-medium text-dashboard-blue
              hover:underline focus-visible:outline-2
              focus-visible:outline-dashboard-focus
            "
          >
            Open related page
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        ) : (
          <span className="text-xs text-dashboard-muted">
            Related page unavailable
          </span>
        )}
      </footer>
    </article>
  );
}
