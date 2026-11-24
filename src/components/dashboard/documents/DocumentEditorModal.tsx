"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import toast from "react-hot-toast";

import { adminRequestError } from "@/hooks/useAdminResource";
import { documentsService } from "@/services/documents.service";
import { useAuthStore } from "@/store/auth.store";

import {
  DocumentDialog,
  documentInput,
  documentLabel
} from "./DocumentPrimitives";

import type { DocumentInput, StudioDocument } from "@/types/documents";

interface DocumentEditorModalProps {
  document?: StudioDocument;
  onClose: () => void;
  onSaved: () => Promise<boolean>;
}

const OPTIONAL_FIELDS = [
  { name: "device_name", label: "Device name", maximum: 200 },
  { name: "part_number", label: "Part number", maximum: 200 },
  { name: "keywords", label: "Keywords", maximum: 1000 },
  { name: "proc_type", label: "Procedure type", maximum: 200 },
  { name: "format", label: "Format", maximum: 200 },
  { name: "hw", label: "Hardware reference", maximum: 200 },
  { name: "report_type", label: "Report type", maximum: 200 },
  { name: "project", label: "Project reference", maximum: 200 }
] as const;

function text(form: FormData, field: string): string {
  const value = form.get(field);

  return typeof value === "string" ? value.trim() : "";
}

export default function DocumentEditorModal({
  document,
  onClose,
  onSaved
}: DocumentEditorModalProps) {
  const id = useId();

  const mounted = useRef(false);
  const lock = useRef(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  function close() {
    if (!lock.current) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const actor = useAuthStore.getState().user;

    if (lock.current || !actor?.roles.includes("admin")) {
      return;
    }

    setError(null);

    const form = new FormData(event.currentTarget);

    const body: DocumentInput = {
      name: text(form, "name"),
      section: text(form, "section"),
      category: text(form, "category"),
      pdf_url: text(form, "pdf_url") || null,
      summary: text(form, "summary") || null,
      report_date: text(form, "report_date") || null
    };

    if (!body.name || !body.section || !body.category) {
      setError("Enter a document name, section and category.");
      return;
    }

    for (const field of OPTIONAL_FIELDS) {
      body[field.name] = text(form, field.name) || null;
    }

    const actorId = actor.id;

    function current() {
      const user = useAuthStore.getState().user;

      return (
        mounted.current &&
        user?.id === actorId &&
        Boolean(user?.roles.includes("admin"))
      );
    }

    lock.current = true;
    setSaving(true);

    try {
      try {
        if (document) {
          await documentsService.update(document.id, body);
        } else {
          await documentsService.create(body);
        }
      } catch (failure) {
        if (current()) {
          setError(adminRequestError(failure));
        }
        return;
      }

      if (!current()) return;

      toast.success(document ? "Document updated." : "Document created.");

      const refreshed = await onSaved().catch(() => false);

      if (!current()) return;

      if (!refreshed) {
        toast.error("Document saved, but the page could not fully refresh.");
      }

      onClose();
    } finally {
      lock.current = false;

      if (mounted.current) setSaving(false);
    }
  }

  return (
    <DocumentDialog
      title={document ? "Edit document" : "Add document"}
      busy={saving}
      onClose={close}
    >
      <form onSubmit={(event) => void submit(event)}>
        <fieldset disabled={saving} className="min-w-0 space-y-5 p-5">
          <div>
            <label htmlFor={`${id}-name`} className={documentLabel}>
              Document name
            </label>

            <input
              id={`${id}-name`}
              name="name"
              required
              maxLength={300}
              defaultValue={document?.name ?? ""}
              className={documentInput}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-section`} className={documentLabel}>
                Section
              </label>

              <input
                id={`${id}-section`}
                name="section"
                required
                maxLength={100}
                list={`${id}-sections`}
                defaultValue={document?.section ?? "manual"}
                className={documentInput}
              />

              <datalist id={`${id}-sections`}>
                <option value="manual" />
                <option value="procedure" />
                <option value="report" />
              </datalist>
            </div>

            <div>
              <label htmlFor={`${id}-category`} className={documentLabel}>
                Category
              </label>

              <input
                id={`${id}-category`}
                name="category"
                required
                maxLength={100}
                list={`${id}-categories`}
                defaultValue={document?.category ?? "Video"}
                className={documentInput}
              />

              <datalist id={`${id}-categories`}>
                <option value="Video" />
                <option value="Audio" />
                <option value="Photo" />
                <option value="Document" />
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-pdf`} className={documentLabel}>
              PDF URL · optional
            </label>

            <input
              id={`${id}-pdf`}
              name="pdf_url"
              type="url"
              defaultValue={document?.pdf_url ?? ""}
              placeholder="https://…"
              className={documentInput}
            />

            <p className="mt-2 text-xs text-dashboard-muted">
              Link an existing PDF. File uploading is not included yet.
            </p>
          </div>

          <div>
            <label htmlFor={`${id}-summary`} className={documentLabel}>
              Summary · optional
            </label>

            <textarea
              id={`${id}-summary`}
              name="summary"
              rows={3}
              maxLength={12000}
              defaultValue={document?.summary ?? ""}
              className={`${documentInput} resize-y`}
            />
          </div>

          <details className="border-t border-dashboard-border pt-4">
            <summary className="cursor-pointer text-[13px] font-medium text-dashboard-blue">
              Additional information
            </summary>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {OPTIONAL_FIELDS.map((field) => (
                <div key={field.name}>
                  <label
                    htmlFor={`${id}-${field.name}`}
                    className={documentLabel}
                  >
                    {field.label}
                  </label>

                  <input
                    id={`${id}-${field.name}`}
                    name={field.name}
                    maxLength={field.maximum}
                    defaultValue={document?.[field.name] ?? ""}
                    className={documentInput}
                  />
                </div>
              ))}

              <div>
                <label htmlFor={`${id}-report-date`} className={documentLabel}>
                  Report date
                </label>

                <input
                  id={`${id}-report-date`}
                  name="report_date"
                  type="date"
                  defaultValue={document?.report_date?.slice(0, 10) ?? ""}
                  className={documentInput}
                />
              </div>
            </div>
          </details>
        </fieldset>

        {error && (
          <p role="alert" className="px-5 pb-4 text-[13px] text-dashboard-red">
            {error}
          </p>
        )}

        <footer className="flex justify-end gap-3 border-t border-dashboard-border p-5">
          <button
            type="button"
            disabled={saving}
            onClick={close}
            className="dashboard-btn-secondary"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="dashboard-btn-primary"
          >
            {saving ? "Saving…" : "Save document"}
          </button>
        </footer>
      </form>
    </DocumentDialog>
  );
}
