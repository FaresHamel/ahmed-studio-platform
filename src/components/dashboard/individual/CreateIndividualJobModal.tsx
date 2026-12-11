"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import toast from "react-hot-toast";

import { CreateIndividualJobForm } from "./CreateIndividualJobForm";
import { CustomerForm } from "@/components/dashboard/customers/CustomerForm";
import { useCreateCustomer } from "@/hooks/customers/useCreateCustomer";

import type { Customer, NewJobInput } from "@/types/production-api";

interface CreateIndividualJobModalProps {
  busy: boolean;
  error: string | null;
  onSubmit: (input: NewJobInput) => Promise<void>;
  onClose: () => void;
}

export default function CreateIndividualJobModal({
  busy,
  error,
  onSubmit,
  onClose
}: CreateIndividualJobModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [creatingCustomer, setCreatingCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null
  );
  const [customerRevision, setCustomerRevision] = useState(0);

  const customerCreation = useCreateCustomer((customer) => {
    setSelectedCustomer(customer);
    setCustomerRevision((value) => value + 1);
    setCreatingCustomer(false);

    toast.success("Customer created and selected.");
  });

  const blocked = busy || customerCreation.busy;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;

      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  function returnToJob() {
    if (blocked) return;

    customerCreation.clearError();
    setCreatingCustomer(false);
  }

  function close() {
    if (blocked) return;

    if (creatingCustomer) {
      returnToJob();
      return;
    }

    onClose();
  }

  function openCustomerCreation() {
    if (blocked) return;

    customerCreation.clearError();
    setCreatingCustomer(true);

    dialogRef.current?.scrollTo({ top: 0 });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={
        creatingCustomer
          ? "Create customer for Individual job"
          : "Create Individual job"
      }
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="
        m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl
        overflow-y-auto rounded-[10px]
        border border-dashboard-border
        bg-dashboard-surface text-dashboard-text
        shadow-xl backdrop:bg-black/50
      "
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          {creatingCustomer ? (
            <button
              type="button"
              disabled={blocked}
              onClick={returnToJob}
              className="inline-flex items-center gap-2 rounded-[10px] px-2 py-2 text-sm text-dashboard-muted hover:bg-color-hove hover:text-dashboard-text focus-visible:outline-2 focus-visible:outline-dashboard-focus disabled:opacity-40"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Individual job
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            disabled={blocked}
            onClick={close}
            aria-label={
              creatingCustomer
                ? "Cancel customer creation and return to job"
                : "Close create job"
            }
            className="
              inline-flex size-8 shrink-0 items-center
              justify-center rounded-[10px]
              text-dashboard-muted transition-colors
              hover:bg-color-hove hover:text-dashboard-text
              focus-visible:outline-2
              focus-visible:outline-dashboard-focus
              disabled:cursor-not-allowed disabled:opacity-40
            "
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Keep the job form mounted to preserve its fields. */}
        <div hidden={creatingCustomer}>
          <CreateIndividualJobForm
            busy={blocked}
            error={error}
            selected={selectedCustomer}
            onSelectCustomer={setSelectedCustomer}
            customerRevision={customerRevision}
            onCreateCustomer={openCustomerCreation}
            onSubmit={onSubmit}
            onCancel={close}
          />
        </div>

        {creatingCustomer && (
          <div className="space-y-4">
            <p className="rounded-[10px] bg-color-hove p-3 text-xs leading-5 text-dashboard-muted">
              After saving, this Customer will be selected in your Individual
              job. Your job information will remain filled.
            </p>

            <CustomerForm
              busy={customerCreation.busy}
              error={customerCreation.error}
              onSubmit={customerCreation.create}
              onCancel={returnToJob}
            />
          </div>
        )}
      </div>
    </dialog>
  );
}
