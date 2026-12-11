import { useId } from "react";

import {
  FileText,
  Film,
  Headphones,
  Image as ImageIcon,
  Layers
} from "lucide-react";

import type { OverviewMaterialsSlice } from "@/types/admin-overview";

import { OverviewMetric } from "./OverviewMetric";
import { formatNumber } from "./overview-formatters";

interface Props {
  section?: OverviewMaterialsSlice;
  loading: boolean;
}

const panel = `
  rounded-xl border border-dashboard-border
  bg-dashboard-surface
  shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_16px_-6px_rgba(16,24,40,0.10)]
`;

export function OverviewMaterials({ section, loading }: Props) {
  const id = useId();

  if (!section) {
    return (
      <section
        aria-labelledby={`${id}-title`}
        aria-busy={loading}
        className="space-y-4"
      >
        <h2 id={`${id}-title`} className="text-base font-semibold">
          Materials summary
        </h2>

        {loading ? (
          <div
            role="status"
            aria-label="Loading material totals"
            className="grid grid-cols-2 gap-4 lg:grid-cols-5"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className={`${panel} h-36 animate-pulse bg-dashboard-hover`}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-dashboard-muted">
            Refresh the overview to load material totals.
          </p>
        )}
      </section>
    );
  }

  if (!section.ok) {
    return (
      <section
        aria-labelledby={`${id}-title`}
        className={`${panel} space-y-3 p-5`}
      >
        <h2 id={`${id}-title`} className="text-base font-semibold">
          Materials summary
        </h2>

        <p role="alert" className="text-sm text-dashboard-red">
          Unable to load material totals. Use Refresh data to try again.
        </p>
      </section>
    );
  }

  const summary = section.summary;

  const metrics = [
    {
      title: "Total",
      hint: "Individual and POV combined",
      value: summary.total,
      icon: <Layers size={18} aria-hidden="true" />,
      color: "bg-dashboard-hover text-dashboard-text",
      highlighted: true
    },
    {
      title: "Video",
      hint: "All video formats",
      value: summary.video,
      icon: <Film size={18} aria-hidden="true" />,
      color: "bg-dashboard-blue-soft text-dashboard-blue"
    },
    {
      title: "Audio",
      hint: "All audio formats",
      value: summary.audio,
      icon: <Headphones size={18} aria-hidden="true" />,
      color: "bg-dashboard-violet-soft text-dashboard-violet"
    },
    {
      title: "Photo",
      hint: "Photographic materials",
      value: summary.photo,
      icon: <ImageIcon size={18} aria-hidden="true" />,
      color: "bg-dashboard-cyan-soft text-dashboard-cyan"
    },
    {
      title: "Document",
      hint: "Production materials",
      value: summary.document,
      icon: <FileText size={18} aria-hidden="true" />,
      color: "bg-dashboard-orange-soft text-dashboard-orange"
    }
  ];

  return (
    <section
      aria-labelledby={`${id}-title`}
      aria-busy={loading}
      className="space-y-4"
    >
      <div>
        <h2 id={`${id}-title`} className="text-base font-semibold">
          Materials summary
        </h2>

        <p className="mt-1 text-xs leading-6 text-dashboard-muted">
          All stored Individual and POV materials, including shipped materials
          and completed projects.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {metrics.map(({ value, ...metric }) => (
          <OverviewMetric
            key={metric.title}
            {...metric}
            loading={loading}
            section={{
              ok: true,
              total: value,
              items: []
            }}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-dashboard-muted">
        <span>
          Individual:{" "}
          <strong className="font-medium text-dashboard-text">
            {formatNumber(summary.individualTotal)}
          </strong>
        </span>

        <span>
          POV:{" "}
          <strong className="font-medium text-dashboard-text">
            {formatNumber(summary.povTotal)}
          </strong>
        </span>

        {summary.other > 0 && (
          <span>
            Other / unclassified:{" "}
            <strong className="font-medium text-dashboard-amber">
              {formatNumber(summary.other)}
            </strong>
          </span>
        )}
      </div>

      <section
        aria-labelledby={`${id}-video-title`}
        className={`${panel} overflow-hidden`}
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-dashboard-border px-5 py-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-dashboard-blue-soft text-dashboard-blue"
            >
              <Film size={19} strokeWidth={1.75} />
            </span>

            <div>
              <h3
                id={`${id}-video-title`}
                className="text-[15px] font-semibold"
              >
                Video by type
              </h3>

              <p className="mt-1 text-xs text-dashboard-muted">
                Individual and POV materials combined
              </p>
            </div>
          </div>

          <span className="rounded-full bg-dashboard-blue-soft px-3 py-1.5 text-xs font-medium text-dashboard-blue">
            {formatNumber(summary.video)} total videos
          </span>
        </header>

        {summary.videoFormats.length === 0 ? (
          <p className="px-5 py-8 text-sm text-dashboard-muted">
            No video materials recorded.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left">
              <caption className="sr-only">
                Video formats, material counts, and percentage of all video
                materials
              </caption>

              <thead className="bg-dashboard-hover">
                <tr>
                  <th
                    scope="col"
                    className="px-5 py-3 text-xs font-medium text-dashboard-muted"
                  >
                    Type
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 text-right text-xs font-medium text-dashboard-muted"
                  >
                    Number
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 text-xs font-medium text-dashboard-muted"
                  >
                    Percentage
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-dashboard-border">
                {summary.videoFormats.map((item) => {
                  const percentage =
                    summary.video > 0 ? (item.total / summary.video) * 100 : 0;

                  const percentageLabel =
                    percentage > 0 && percentage < 0.1
                      ? "<0.1"
                      : new Intl.NumberFormat("en", {
                          maximumFractionDigits: 1
                        }).format(percentage);

                  return (
                    <tr
                      key={item.format}
                      className="transition-colors hover:bg-dashboard-hover"
                    >
                      <th
                        scope="row"
                        className="px-5 py-4 text-[13px] font-medium"
                      >
                        <span className="flex items-center gap-2.5">
                          <Film
                            size={15}
                            aria-hidden="true"
                            className="shrink-0 text-dashboard-blue"
                          />

                          <span className="break-words">{item.format}</span>
                        </span>
                      </th>

                      <td className="px-5 py-4 text-right text-sm font-semibold tabular-nums">
                        {formatNumber(item.total)}
                      </td>

                      <td className="w-2/5 px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            aria-hidden="true"
                            className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-dashboard-hover"
                          >
                            <div
                              className="h-full rounded-full bg-dashboard-blue"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, percentage)
                                )}%`
                              }}
                            />
                          </div>

                          <span className="w-14 shrink-0 text-right text-xs tabular-nums text-dashboard-muted">
                            {percentageLabel}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot className="border-t border-dashboard-border bg-dashboard-hover">
                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-[13px] font-semibold"
                  >
                    Total
                  </th>

                  <td className="px-5 py-3 text-right text-sm font-semibold tabular-nums">
                    {formatNumber(summary.video)}
                  </td>

                  <td className="px-5 py-3 text-right text-xs font-semibold tabular-nums">
                    100%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <footer className="border-t border-dashboard-border px-5 py-3">
          <p className="text-xs leading-5 text-dashboard-muted">
            Percentage of all video materials. Types are sorted by quantity.
            Percentages are rounded.
          </p>
        </footer>
      </section>
    </section>
  );
}
