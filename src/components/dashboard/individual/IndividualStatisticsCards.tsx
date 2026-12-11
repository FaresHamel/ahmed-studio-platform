"use client";

import { useCallback } from "react";
import { Layers, Package, Truck, PackageOpen } from "lucide-react";

import { individualService } from "@/services/individual.service";
import { useAdminResource } from "@/hooks/useAdminResource";

export function IndividualStatisticsCards({
  revision = 0
}: {
  revision?: number;
}) {
  const loader = useCallback(
    (signal: AbortSignal) => individualService.statistics(signal),
    []
  );

  const { data, loading, error, refresh } = useAdminResource(
    `individual-statistics-${revision}`,
    loader
  );

  const cards = [
    {
      label: "Total Individual jobs",
      value: data?.totalJobs,
      icon: Layers,
      color: "bg-white/15 text-white"
    },
    {
      label: "Total boxes",
      value: data?.totalBoxes,
      icon: Package,
      color: "bg-dashboard-blue-soft text-dashboard-blue"
    },
    {
      label: "Shipped boxes",
      value: data?.shippedBoxes,
      icon: Truck,
      color: "bg-dashboard-emerald-soft text-dashboard-emerald"
    },
    {
      label: "Unshipped boxes",
      value: data?.unshippedBoxes,
      icon: PackageOpen,
      color: "bg-dashboard-orange-soft text-dashboard-orange"
    }
  ];

  return (
    <div className="space-y-3">
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => {
          const highlighted = index === 0;
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              aria-busy={loading}
              className={`rounded-[10px] border p-4 ${
                highlighted
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-dashboard-border bg-dashboard-surface text-dashboard-text"
              }`}
            >
              <dt className="flex items-center justify-between gap-3">
                <span
                  className={`text-xs ${
                    highlighted ? "text-white" : "text-dashboard-muted"
                  }`}
                >
                  {card.label}
                </span>

                <span
                  aria-hidden="true"
                  className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${card.color}`}
                >
                  <Icon size={17} />
                </span>
              </dt>

              <dd className="mt-3 text-2xl font-semibold tabular-nums">
                {card.value !== undefined
                  ? card.value.toLocaleString("en")
                  : loading
                  ? "…"
                  : "—"}
              </dd>
            </div>
          );
        })}
      </dl>

      <p className="text-xs text-dashboard-muted">
        Totals include all Individual jobs and boxes. Unshipped includes both
        open and closed boxes without a shipment date.
      </p>

      {error && (
        <div role="alert" className="flex items-center gap-3 text-sm">
          <p className="text-dashboard-red">{error}</p>

          <button
            type="button"
            onClick={() => void refresh()}
            className="text-dashboard-blue underline"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
