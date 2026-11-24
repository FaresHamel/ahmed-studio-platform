"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";

import {
  Activity,
  ClipboardList,
  ExternalLink,
  Pencil,
  RefreshCw,
  Trash2
} from "lucide-react";

import { useDocument } from "@/hooks/documents/useDocument";

import DocumentActivity from "@/components/dashboard/documents/DocumentActivity";
import DocumentDeleteModal from "@/components/dashboard/documents/DocumentDeleteModal";
import DocumentEditorModal from "@/components/dashboard/documents/DocumentEditorModal";

import {
  DocumentField,
  DocumentSection,
  documentDate,
  safeDocumentUrl
} from "@/components/dashboard/documents/DocumentPrimitives";

type TabKey = "overview" | "activity";

const TABS = [
  { key: "overview", label: "Overview", icon: ClipboardList },
  { key: "activity", label: "Activity", icon: Activity }
] as const;

export default function DocumentDetailsContainer({
  documentId
}: {
  documentId: string;
}) {
  const id = useId();
  const resource = useDocument(documentId);

  const [active, setActive] = useState<TabKey>("overview");

  const [modal, setModal] = useState<{
    scope: string;
    action: "edit" | "delete";
  } | null>(null);

  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  const scope = JSON.stringify([documentId, resource.accountId]);

  const action = modal?.scope === scope ? modal.action : null;

  if (!resource.initialized || resource.loading) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading document…
      </p>
    );
  }

  if (!resource.allowed) {
    return <p role="alert">You do not have access to this page.</p>;
  }

  if (!resource.data) {
    return (
      <section className="dashboard-card space-y-4 p-5">
        <p role="alert" className="text-[13px] text-dashboard-red">
          {resource.error || "Document not available."}
        </p>

        <button
          type="button"
          onClick={() => void resource.refresh()}
          className="dashboard-btn-secondary"
        >
          Try again
        </button>

        <Link
          href="/dashboard/admin/documents"
          className="block text-[13px] text-dashboard-blue"
        >
          Back to Documents
        </Link>
      </section>
    );
  }

  const { document, activity, activityError } = resource.data;
  const pdf = safeDocumentUrl(document.pdf_url);

  const blocked = resource.refreshing || Boolean(action);

  async function refreshAfterSave() {
    const success = await resource.refresh();

    return success;
  }

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header>
        <Link
          href="/dashboard/admin/documents"
          className="text-[13px] text-dashboard-muted hover:underline"
        >
          ← Back to Documents
        </Link>

        <h1 className="mt-4 break-words text-2xl font-semibold">
          {document.name}
        </h1>

        <p className="mt-2 text-[13px] text-dashboard-muted">
          {document.section} · {document.category}
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          {pdf && (
            <a
              href={pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="dashboard-btn-primary"
            >
              <ExternalLink size={14} aria-hidden="true" />
              Open PDF
            </a>
          )}

          <button
            type="button"
            disabled={blocked}
            onClick={() => setModal({ scope, action: "edit" })}
            className="dashboard-btn-secondary"
          >
            <Pencil size={14} aria-hidden="true" />
            Edit document
          </button>

          <button
            type="button"
            disabled={blocked}
            onClick={() => void resource.refresh()}
            className="dashboard-btn-secondary"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={resource.refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            disabled={blocked}
            onClick={() => setModal({ scope, action: "delete" })}
            className="dashboard-btn-secondary text-dashboard-red"
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete document
          </button>
        </div>
      </header>

      {resource.error && (
        <p
          role="alert"
          className="rounded-lg bg-dashboard-hover p-4 text-[13px] text-dashboard-red"
        >
          {resource.error} Previously loaded information is displayed.
        </p>
      )}

      <div
        role="tablist"
        aria-label="Document details"
        className="grid grid-cols-2 gap-1 rounded-lg bg-dashboard-hover p-1.5"
      >
        {TABS.map((tab, index) => {
          const Icon = tab.icon;
          const selected = active === tab.key;

          return (
            <button
              key={tab.key}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              id={`${id}-${tab.key}-tab`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${id}-${tab.key}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.key)}
              onKeyDown={(event) => {
                let target: number;

                switch (event.key) {
                  case "ArrowRight":
                    target = (index + 1) % TABS.length;
                    break;
                  case "ArrowLeft":
                    target = (index - 1 + TABS.length) % TABS.length;
                    break;
                  case "Home":
                    target = 0;
                    break;
                  case "End":
                    target = TABS.length - 1;
                    break;
                  default:
                    return;
                }

                event.preventDefault();
                setActive(TABS[target].key);
                buttons.current[target]?.focus();
              }}
              className={`flex min-h-10 items-center justify-center gap-2 rounded-md px-3 py-2 text-[13px] font-medium ${
                selected
                  ? "bg-dashboard-surface text-dashboard-text shadow-sm"
                  : "text-dashboard-muted"
              }`}
            >
              <Icon size={14} aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={`${id}-overview-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-overview-tab`}
        hidden={active !== "overview"}
        tabIndex={0}
        className="space-y-5"
      >
        <DocumentSection title="Document information">
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <DocumentField label="Name" value={document.name} />
            <DocumentField label="Section" value={document.section} />
            <DocumentField label="Category" value={document.category} />
            <DocumentField label="Device" value={document.device_name} />
            <DocumentField label="Part number" value={document.part_number} />
            <DocumentField label="Keywords" value={document.keywords} />
            <DocumentField
              label="Created by"
              value={
                document.users?.profiles?.display_name || document.users?.email
              }
            />
            <DocumentField
              label="Created"
              value={documentDate(document.created_at)}
            />
          </dl>
        </DocumentSection>

        <DocumentSection title="Summary">
          <div className="rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900/70">
            <p className="whitespace-pre-wrap break-words text-[13px] leading-6">
              {document.summary || "No summary recorded."}
            </p>
          </div>
        </DocumentSection>

        <DocumentSection title="Additional information">
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <DocumentField label="Procedure type" value={document.proc_type} />
            <DocumentField label="Format" value={document.format} />
            <DocumentField label="Hardware reference" value={document.hw} />
            <DocumentField label="Report type" value={document.report_type} />
            <DocumentField
              label="Report date"
              value={documentDate(document.report_date, true)}
            />
            <DocumentField label="Project reference" value={document.project} />
          </dl>
        </DocumentSection>
      </div>

      <div
        id={`${id}-activity-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-activity-tab`}
        hidden={active !== "activity"}
        tabIndex={0}
      >
        <DocumentActivity activity={activity} error={activityError} />
      </div>

      {action === "edit" && (
        <DocumentEditorModal
          key={`${scope}-edit`}
          document={document}
          onClose={() => setModal(null)}
          onSaved={refreshAfterSave}
        />
      )}

      {action === "delete" && (
        <DocumentDeleteModal
          key={`${scope}-delete`}
          document={document}
          onClose={() => setModal(null)}
        />
      )}
    </section>
  );
}
