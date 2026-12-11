import { PackageCheck, Pencil, Plus } from "lucide-react";

interface JobDeliveryMethodSectionProps {
  methodName: string | null;
  isAdmin: boolean;
  busy: boolean;
  onEdit: () => void;
}

export default function JobDeliveryMethodSection({
  methodName,
  isAdmin,
  busy,
  onEdit
}: JobDeliveryMethodSectionProps) {
  const selected = Boolean(methodName?.trim());
  const ActionIcon = selected ? Pencil : Plus;

  return (
    <section className="rounded-[10px] border border-dashboard-border bg-dashboard-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-dashboard-blue-soft text-dashboard-blue"
          >
            <PackageCheck size={20} strokeWidth={1.75} />
          </span>

          <div>
            <h2 className="text-[15px] font-semibold">Delivery method</h2>

            <p className="mt-1 text-xs text-dashboard-muted">
              Customer’s preferred delivery method for this job
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            disabled={busy}
            onClick={onEdit}
            className="dashboard-btn-secondary"
          >
            <ActionIcon size={15} aria-hidden="true" />
            {selected ? "Change delivery method" : "Set delivery method"}
          </button>
        )}
      </div>

      <div className="mt-4 rounded-[10px] bg-color-hove p-4">
        <p className="text-sm font-semibold text-dashboard-text">
          {selected ? methodName : "No delivery method selected"}
        </p>

        <p className="mt-2 text-[13px] leading-6 text-dashboard-muted">
          {selected
            ? `The customer wants the digitized files for this Individual job, including materials from all related boxes, delivered using ${methodName}.`
            : "Select how the customer wants to receive the digitized files for this Individual job, including materials from all related boxes."}
        </p>
      </div>
    </section>
  );
}
