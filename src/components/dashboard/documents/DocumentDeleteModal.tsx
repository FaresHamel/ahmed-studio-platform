"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { adminRequestError } from "@/hooks/useAdminResource";
import { documentsService } from "@/services/documents.service";
import { useAuthStore } from "@/store/auth.store";

import { DocumentDialog } from "./DocumentPrimitives";
import type { StudioDocument } from "@/types/documents";

export default function DocumentDeleteModal({
  document,
  onClose
}: {
  document: StudioDocument;
  onClose: () => void;
}) {
  const router = useRouter();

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

    if (lock.current || !actor?.roles.includes("admin")) return;

    const actorId = actor.id;

    lock.current = true;
    setSaving(true);
    setError(null);

    try {
      await documentsService.remove(document.id);

      const current = useAuthStore.getState().user;

      if (
        !mounted.current ||
        current?.id !== actorId ||
        !current.roles.includes("admin")
      ) {
        return;
      }

      toast.success("Document deleted.");
      router.replace("/dashboard/admin/documents");
    } catch (failure) {
      if (mounted.current && useAuthStore.getState().user?.id === actorId) {
        setError(adminRequestError(failure));
      }
    } finally {
      lock.current = false;

      if (mounted.current) setSaving(false);
    }
  }

  return (
    <DocumentDialog title="Delete document" busy={saving} onClose={close}>
      <form onSubmit={(event) => void submit(event)}>
        <div className="space-y-3 p-5">
          <p className="text-[13px] leading-6">
            Delete <strong>{document.name}</strong>?
          </p>

          <p className="text-xs leading-5 text-dashboard-muted">
            This removes the document entry. Its external PDF file is not
            deleted. Audit history remains saved.
          </p>

          {error && (
            <p role="alert" className="text-[13px] text-dashboard-red">
              {error}
            </p>
          )}
        </div>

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
            className="dashboard-btn-secondary text-dashboard-red"
          >
            {saving ? "Deleting…" : "Delete document"}
          </button>
        </footer>
      </form>
    </DocumentDialog>
  );
}
