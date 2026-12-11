import Link from "next/link";
import type { ReactNode } from "react";

import type { OverviewSlice } from "@/types/admin-overview";
import { formatNumber } from "./overview-formatters";

interface OverviewMetricProps {
  title: string;
  hint: string;
  section?: OverviewSlice<unknown>;
  loading: boolean;
  icon: ReactNode;
  color: string;
  highlighted?: boolean;
  href?: string;
}

export function OverviewMetric({
  title,
  hint,
  section,
  loading,
  icon,
  color,
  highlighted = false,
  href
}: OverviewMetricProps) {
  const className = `
    block min-w-0 rounded-xl border p-5
    transition-shadow duration-200
    ${
      href
        ? `
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-dashboard-focus
        `
        : ""
    }
    ${
      highlighted
        ? `
          border-[#2563EB] bg-[#2563EB] text-white
          shadow-[0_6px_20px_-8px_rgba(37,99,235,0.55)]
          hover:shadow-[0_10px_26px_-8px_rgba(37,99,235,0.65)]
        `
        : `
          border-dashboard-border bg-dashboard-surface
          shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_16px_-6px_rgba(16,24,40,0.10)]
          hover:shadow-[0_2px_4px_rgba(16,24,40,0.06),0_10px_24px_-8px_rgba(16,24,40,0.14)]
        `
    }
  `;

  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2
          className={`text-sm font-medium ${
            highlighted ? "text-white" : "text-dashboard-muted"
          }`}
        >
          {title}
        </h2>

        <span
          aria-hidden="true"
          className={`
            inline-flex size-10 shrink-0
            items-center justify-center rounded-xl
            ${highlighted ? "bg-white/15 text-white" : color}
          `}
        >
          {icon}
        </span>
      </div>

      {loading && !section ? (
        <div
          className={`
            mt-4 h-9 w-20 animate-pulse rounded-lg
            ${highlighted ? "bg-white/20" : "bg-dashboard-hover"}
          `}
        />
      ) : (
        <p
          className={`
            mt-4 font-semibold tracking-tight tabular-nums
            ${
              section?.ok
                ? `text-3xl ${
                    highlighted ? "text-white" : "text-dashboard-text"
                  }`
                : `text-sm ${highlighted ? "text-white" : "text-dashboard-red"}`
            }
          `}
        >
          {section?.ok ? formatNumber(section.total) : "Unable to load"}
        </p>
      )}

      <p
        className={`mt-2 text-xs leading-5 ${
          highlighted ? "text-white" : "text-dashboard-muted"
        }`}
      >
        {hint}
      </p>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={className}
        aria-label={`View ${title.toLowerCase()}`}
        aria-busy={loading}
      >
        {content}
      </Link>
    );
  }

  return (
    <section className={className} aria-label={title} aria-busy={loading}>
      {content}
    </section>
  );
}
