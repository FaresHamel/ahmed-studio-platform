"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, FileText, Plus, RefreshCw } from "lucide-react";

import { useDocuments } from "@/hooks/documents/useDocuments";

import DocumentEditorModal from "@/components/dashboard/documents/DocumentEditorModal";

import {
  documentDate,
  documentInput,
  safeDocumentUrl
} from "@/components/dashboard/documents/DocumentPrimitives";

export default function DocumentsContainer() {
  const {
    accountId,
    initialized,
    allowed,
    documents,
    total,
    totalPages,
    page,
    limit,
    section,
    category,
    setSection,
    setCategory,
    setPage,
    searching,
    loading,
    refreshing,
    error,
    refresh
  } = useDocuments();

  const [editorAccount, setEditorAccount] = useState<string | null>(null);

  const editorOpen = Boolean(accountId) && editorAccount === accountId;

  const pending = loading || refreshing || searching;

  if (!initialized) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading documents…
      </p>
    );
  }

  if (!allowed) {
    return <p role="alert">You do not have access to this page.</p>;
  }

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold">
            <FileText
              size={22}
              aria-hidden="true"
              className="text-dashboard-blue"
            />
            Documents
          </h1>

          <p className="mt-2 text-sm text-dashboard-muted">
            Manuals, procedures and reports. Search using the top bar.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            disabled={pending || editorOpen}
            onClick={() => void refresh()}
            className="dashboard-btn-secondary"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            disabled={editorOpen}
            onClick={() => setEditorAccount(accountId ?? null)}
            className="dashboard-btn-primary"
          >
            <Plus size={14} aria-hidden="true" />
            Add document
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-3">
        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">Section</span>

          <div className="relative">
            <select
              value={section}
              onChange={(event) => setSection(event.target.value)}
              className={`${documentInput} appearance-none pr-10`}
            >
              <option value="">All sections</option>
              <option value="manual">Manuals</option>
              <option value="procedure">Procedures</option>
              <option value="report">Reports</option>
            </select>

            <ChevronDown
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-dashboard-muted"
            />
          </div>
        </label>

        <label className="space-y-2">
          <span className="block text-xs text-dashboard-muted">Category</span>

          <div className="relative">
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className={`${documentInput} appearance-none pr-10`}
            >
              <option value="">All categories</option>
              <option value="Video">Video</option>
              <option value="Audio">Audio</option>
              <option value="Photo">Photo</option>
              <option value="Document">Document</option>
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
        <div role="alert" className="rounded-lg bg-dashboard-hover p-4">
          <p className="text-[13px] text-dashboard-red">{error}</p>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void refresh()}
            className="dashboard-btn-secondary mt-3"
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
          <table className="w-full min-w-[780px] text-left text-[13px]">
            <caption className="sr-only">Document library</caption>

            <thead className="bg-[#F3F6F4] text-dashboard-muted dark:bg-slate-800">
              <tr>
                {[
                  "Document",
                  "Section",
                  "Category",
                  "Device",
                  "Created",
                  "Actions"
                ].map((label) => (
                  <th key={label} scope="col" className="px-5 py-4 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading || documents.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-dashboard-muted"
                  >
                    {loading
                      ? "Loading documents…"
                      : error
                      ? "Documents could not be loaded."
                      : "No documents found."}
                  </td>
                </tr>
              ) : (
                documents.map((document) => {
                  const url = `/dashboard/admin/documents/${encodeURIComponent(
                    document.id
                  )}`;

                  const pdf = safeDocumentUrl(document.pdf_url);

                  return (
                    <tr
                      key={document.id}
                      className="border-t border-dashboard-border align-top hover:bg-dashboard-hover/50"
                    >
                      <td className="max-w-72 px-5 py-4">
                        <Link
                          href={url}
                          className="break-words font-medium text-dashboard-blue hover:underline"
                        >
                          {document.name}
                        </Link>

                        {document.summary && (
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-dashboard-muted">
                            {document.summary}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 capitalize">
                        {document.section}
                      </td>

                      <td className="px-5 py-4">{document.category}</td>

                      <td className="px-5 py-4">
                        {document.device_name || "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {documentDate(document.created_at, true)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-3 whitespace-nowrap text-xs">
                          <Link
                            href={url}
                            className="text-dashboard-blue hover:underline"
                          >
                            Open details
                          </Link>

                          {pdf && (
                            <a
                              href={pdf}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-dashboard-blue hover:underline"
                            >
                              Open PDF
                            </a>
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

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashboard-border p-5 text-xs">
          <p className="text-dashboard-muted">
            {pending
              ? "Loading results…"
              : error
              ? "Results could not refresh."
              : `Showing ${total === 0 ? 0 : (page - 1) * limit + 1}–${Math.min(
                  page * limit,
                  total
                )} of ${total}`}
          </p>

          <nav
            aria-label="Documents pagination"
            className="flex items-center gap-3"
          >
            <button
              type="button"
              disabled={pending || Boolean(error) || page <= 1}
              onClick={() => setPage(page - 1)}
              className="dashboard-btn-secondary"
            >
              Previous
            </button>

            <span>
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={pending || Boolean(error) || page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="dashboard-btn-secondary"
            >
              Next
            </button>
          </nav>
        </footer>
      </div>

      {editorOpen && (
        <DocumentEditorModal
          key={accountId}
          onClose={() => setEditorAccount(null)}
          onSaved={refresh}
        />
      )}
    </section>
  );
}
