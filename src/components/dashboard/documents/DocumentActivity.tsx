import { FileText } from "lucide-react";

import {
  DocumentSection,
  documentDate,
  safeDocumentUrl
} from "./DocumentPrimitives";

import type { DocumentActivityResponse } from "@/types/documents";

const FIELDS = [
  { key: "name", label: "Name" },
  { key: "section", label: "Section" },
  { key: "category", label: "Category" },
  { key: "device_name", label: "Device" },
  { key: "part_number", label: "Part number" },
  { key: "keywords", label: "Keywords" },
  { key: "summary", label: "Summary" },
  { key: "pdf_url", label: "PDF URL" },
  { key: "proc_type", label: "Procedure type" },
  { key: "format", label: "Format" },
  { key: "hw", label: "Hardware" },
  { key: "report_date", label: "Report date" },
  { key: "report_type", label: "Report type" },
  { key: "project", label: "Project reference" }
];

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function Snapshot({ value }: { value: unknown }) {
  if (value == null) {
    return <p className="text-xs text-dashboard-muted">Not recorded.</p>;
  }

  const saved = object(value);

  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {FIELDS.map((field) => {
        const raw = saved[field.key];
        const text = typeof raw === "string" ? raw : null;

        const url = field.key === "pdf_url" ? safeDocumentUrl(text) : null;

        return (
          <div
            key={field.key}
            className="rounded-lg bg-[#F3F6F4] p-3 dark:bg-slate-900/70"
          >
            <dt className="text-xs text-dashboard-muted">{field.label}</dt>

            <dd className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6">
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-dashboard-blue hover:underline"
                >
                  Open PDF
                </a>
              ) : field.key === "report_date" && text ? (
                documentDate(text, true)
              ) : (
                text || "Not recorded"
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default function DocumentActivity({
  activity,
  error
}: {
  activity?: DocumentActivityResponse;
  error?: string;
}) {
  const labels: Record<string, string> = {
    create: "Document created",
    update: "Document updated",
    delete: "Document deleted"
  };

  return (
    <DocumentSection title="Document activity">
      {error && (
        <p role="alert" className="mb-4 text-[13px] text-dashboard-red">
          {error}
        </p>
      )}

      <div className="space-y-4">
        {activity?.data.map((event) => (
          <article
            key={event.id}
            className="rounded-xl border border-dashboard-border p-5"
          >
            <header className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs text-dashboard-muted">
                <FileText
                  size={15}
                  aria-hidden="true"
                  className="text-dashboard-blue"
                />
                Document history
              </span>

              <time
                dateTime={event.at}
                className="text-xs text-dashboard-muted"
              >
                {documentDate(event.at)}
              </time>
            </header>

            <h3 className="mt-4 text-[15px] font-semibold">
              {labels[event.action] || event.action}
            </h3>

            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-dashboard-blue">
                View changes
              </summary>

              <div className="mt-4 space-y-5">
                <div>
                  <h4 className="mb-3 text-[13px] font-semibold">Before</h4>
                  <Snapshot value={event.old_value} />
                </div>

                <div>
                  <h4 className="mb-3 text-[13px] font-semibold">After</h4>
                  <Snapshot value={event.new_value} />
                </div>
              </div>
            </details>

            <footer className="mt-5 flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-dashboard-hover text-xs font-semibold"
              >
                {event.author_name.charAt(0).toUpperCase()}
              </span>

              <p className="break-words text-[13px]">{event.author_name}</p>
            </footer>
          </article>
        ))}
      </div>

      {!error && !activity?.data.length && (
        <p className="text-[13px] text-dashboard-muted">
          No document activity recorded.
        </p>
      )}

      {activity?.has_more && (
        <p className="mt-4 text-xs text-dashboard-muted">
          Showing the latest 100 events. Earlier history remains saved.
        </p>
      )}
    </DocumentSection>
  );
}
