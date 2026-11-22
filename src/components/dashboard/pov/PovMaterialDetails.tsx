import { ClipboardList, FileText, Settings2, ListChecks } from "lucide-react";

import { povDate } from "@/lib/pov/display";
import { PovField, PovSection } from "./PovDetailsLayout";

import type { PovRecord } from "@/types/production-api";

interface PovMaterialDetailsProps {
  record: PovRecord;
}

const STATUS_LABELS: Record<string, string> = {
  on_shelf: "On shelf",
  in_progress: "In progress",
  done: "Done"
};

function value(input: string | number | null | undefined): string {
  if (input === null || input === undefined || input === "") {
    return "Not recorded";
  }

  return String(input);
}

function imageLink(input: string | null): string | null {
  if (!input) return null;

  try {
    const url = new URL(input);

    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export default function PovMaterialDetails({
  record
}: PovMaterialDetailsProps) {
  const referenceImage = imageLink(record.photo_url);

  const outputs = [
    { label: "Trim", enabled: record.trim },
    { label: "Restoration", enabled: record.restoration },
    { label: "Master file", enabled: record.master_file },
    { label: "Access copy", enabled: record.access_copy }
  ];

  return (
    <div className="space-y-5">
      <PovSection title="Material identification" icon={ClipboardList}>
        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <PovField label="Material ID">
            {value(record.tape_code || record.barcode)}
          </PovField>

          <PovField label="Material number">{record.record_no}</PovField>

          <PovField label="Media type">
            <span className="capitalize">{value(record.media_type)}</span>
          </PovField>

          <PovField label="Format">{value(record.format)}</PovField>

          <PovField label="Label / title">{value(record.label)}</PovField>

          <PovField label="Internal reference">
            {value(record.internal_ref)}
          </PovField>

          <PovField label="Status">
            {STATUS_LABELS[record.status] || record.status}
          </PovField>
        </dl>
      </PovSection>

      <PovSection title="Technical information" icon={Settings2}>
        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <PovField label="Capacity">{value(record.capacity)}</PovField>

          <PovField label="Duration">
            {record.duration == null
              ? "Not recorded"
              : `${record.duration} minutes`}
          </PovField>

          <PovField label="Color system">{value(record.color_system)}</PovField>

          <PovField label="Frame rate">{value(record.frame_rate)}</PovField>

          <PovField label="Resolution">{value(record.resolution)}</PovField>

          <PovField label="Aspect ratio">{value(record.aspect_ratio)}</PovField>

          <PovField label="File size">
            {record.file_size == null
              ? "Not recorded"
              : `${record.file_size} GB`}
          </PovField>
        </dl>
      </PovSection>

      <PovSection title="Outputs" icon={ListChecks}>
        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {outputs.map((output) => (
            <PovField key={output.label} label={output.label}>
              <span
                className={`
                  inline-flex rounded-full px-2 py-0.5 text-xs
                  ${
                    output.enabled
                      ? "bg-dashboard-green-soft text-dashboard-green"
                      : "bg-dashboard-hover text-dashboard-muted"
                  }
                `}
              >
                {output.enabled ? "Yes" : "No"}
              </span>
            </PovField>
          ))}
        </dl>
      </PovSection>

      <PovSection title="Notes and registration" icon={FileText}>
        <div className="rounded-lg bg-[#EAECF0] p-4 dark:bg-slate-800">
          <p className="text-xs font-medium text-dashboard-muted">
            Material notes
          </p>

          <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6">
            {record.note?.trim() || "No notes recorded."}
          </p>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <PovField label="Reference image">
            {referenceImage ? (
              <a
                href={referenceImage}
                target="_blank"
                rel="noopener noreferrer"
                className="text-dashboard-blue hover:underline"
              >
                Open reference image
              </a>
            ) : (
              "Not available"
            )}
          </PovField>

          <PovField label="Created by">{value(record.created_by)}</PovField>

          <PovField label="Created">{povDate(record.created_at)}</PovField>

          <PovField label="Last updated">{povDate(record.updated_at)}</PovField>
        </dl>
      </PovSection>
    </div>
  );
}
