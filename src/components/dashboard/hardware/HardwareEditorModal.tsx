"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import toast from "react-hot-toast";

import { adminRequestError } from "@/hooks/useAdminResource";
import { hardwareService } from "@/services/hardware.service";
import { useAuthStore } from "@/store/auth.store";
import { hardwareFormats } from "@/lib/hardware/hardware-display";

import type { HardwareAsset, HardwareInput } from "@/types/hardware";

import {
  HardwareDialog,
  hardwareInput,
  hardwareLabel
} from "./HardwarePrimitives";

interface HardwareEditorModalProps {
  asset?: HardwareAsset;
  onClose: () => void;
  onSaved: () => Promise<boolean>;
}

export default function HardwareEditorModal({
  asset,
  onClose,
  onSaved
}: HardwareEditorModalProps) {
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const actor = useAuthStore.getState().user;

    if (lock.current) return;

    if (!actor?.roles.includes("admin")) {
      setError("Only admins can manage equipment.");
      return;
    }

    const form = new FormData(event.currentTarget);

    const text = (name: string) => String(form.get(name) ?? "").trim();

    const nullable = (name: string) => text(name) || null;

    const warrantyText = text("warranty_months");

    const warrantyMonths = warrantyText === "" ? null : Number(warrantyText);

    if (
      warrantyMonths !== null &&
      (!Number.isInteger(warrantyMonths) ||
        warrantyMonths < 0 ||
        warrantyMonths > 1200)
    ) {
      setError("Warranty months must be a whole number from 0 to 1200.");
      return;
    }

    const input: HardwareInput = {
      part_name: text("part_name"),
      part_number: text("part_number"),
      serial_number: text("serial_number"),
      device_type: text("device_type"),
      device_kind: nullable("device_kind"),
      manufacturer: nullable("manufacturer"),
      barcode: nullable("barcode"),
      condition: text("condition") === "used" ? "used" : "new",
      supported_formats: text("supported_formats")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      warranty_months: warrantyMonths,
      warranty_start: nullable("warranty_start"),
      location: nullable("location"),
      note: nullable("note")
    };

    lock.current = true;
    setSaving(true);
    setError(null);

    function isCurrent() {
      const current = useAuthStore.getState().user;

      return (
        mounted.current &&
        current?.id === actor!.id &&
        Boolean(current.roles.includes("admin"))
      );
    }

    try {
      try {
        if (asset) {
          await hardwareService.update(asset.id, input);
        } else {
          await hardwareService.create(input);
        }
      } catch (failure) {
        if (isCurrent()) {
          setError(adminRequestError(failure, "Could not save the equipment."));
        }

        return;
      }

      if (!isCurrent()) return;

      toast.success(asset ? "Equipment updated." : "Equipment created.");

      let refreshed = false;

      try {
        refreshed = await onSaved();
      } catch {
        // The equipment was saved; refreshing is a separate request.
      }

      if (!isCurrent()) return;

      if (!refreshed) {
        toast.error(
          "Equipment saved, but the page could not refresh. Reload the page."
        );
      }

      onClose();
    } finally {
      lock.current = false;

      if (mounted.current) setSaving(false);
    }
  }

  const identityFields = [
    {
      name: "part_name",
      label: "Equipment name",
      value: asset?.part_name,
      required: true,
      maxLength: 200
    },
    {
      name: "device_type",
      label: "Device type",
      value: asset?.device_type,
      required: true,
      maxLength: 100
    },
    {
      name: "part_number",
      label: "Part / model number",
      value: asset?.part_number,
      required: true,
      maxLength: 200
    },
    {
      name: "serial_number",
      label: "Serial number",
      value: asset?.serial_number,
      required: true,
      maxLength: 200
    },
    {
      name: "manufacturer",
      label: "Manufacturer",
      value: asset?.manufacturer,
      required: false,
      maxLength: 200
    },
    {
      name: "device_kind",
      label: "Device subtype",
      value: asset?.device_kind,
      required: false,
      maxLength: 100
    },
    {
      name: "barcode",
      label: "Barcode",
      value: asset?.barcode,
      required: false,
      maxLength: 200
    },
    {
      name: "location",
      label: "Location",
      value: asset?.location,
      required: false,
      maxLength: 300
    }
  ];

  return (
    <HardwareDialog
      title={asset ? "Edit equipment" : "Add equipment"}
      busy={saving}
      onClose={() => {
        if (!lock.current) onClose();
      }}
    >
      <form onSubmit={(event) => void submit(event)} className="space-y-5">
        <fieldset disabled={saving} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {identityFields.map((field) => (
              <div key={field.name}>
                <label
                  htmlFor={`${id}-${field.name}`}
                  className={hardwareLabel}
                >
                  {field.label}
                  {field.required && (
                    <span aria-hidden="true" className="text-dashboard-red">
                      {" "}
                      *
                    </span>
                  )}
                </label>

                <input
                  id={`${id}-${field.name}`}
                  name={field.name}
                  required={field.required}
                  maxLength={field.maxLength}
                  defaultValue={field.value ?? ""}
                  className={hardwareInput}
                />
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-condition`} className={hardwareLabel}>
                Condition
              </label>

              <select
                id={`${id}-condition`}
                name="condition"
                defaultValue={asset?.condition === "used" ? "used" : "new"}
                className={hardwareInput}
              >
                <option value="new">New</option>
                <option value="used">Used</option>
              </select>
            </div>

            <div>
              <label htmlFor={`${id}-formats`} className={hardwareLabel}>
                Supported formats
              </label>

              <input
                id={`${id}-formats`}
                name="supported_formats"
                defaultValue={hardwareFormats(asset?.supported_formats).join(
                  ", "
                )}
                placeholder="DVCAM, DV, VHS"
                className={hardwareInput}
              />

              <p className="mt-1 text-xs text-dashboard-muted">
                Separate formats with commas.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-warranty-start`} className={hardwareLabel}>
                Warranty start
              </label>

              <input
                id={`${id}-warranty-start`}
                name="warranty_start"
                type="date"
                defaultValue={asset?.warranty_start?.slice(0, 10) ?? ""}
                className={hardwareInput}
              />
            </div>

            <div>
              <label
                htmlFor={`${id}-warranty-months`}
                className={hardwareLabel}
              >
                Warranty months
              </label>

              <input
                id={`${id}-warranty-months`}
                name="warranty_months"
                type="number"
                min={0}
                max={1200}
                step={1}
                defaultValue={asset?.warranty_months ?? ""}
                className={hardwareInput}
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-note`} className={hardwareLabel}>
              Notes
            </label>

            <textarea
              id={`${id}-note`}
              name="note"
              rows={4}
              maxLength={12000}
              defaultValue={asset?.note ?? ""}
              className={`${hardwareInput} resize-y`}
            />
          </div>
        </fieldset>

        {!asset && (
          <p className="rounded-lg bg-[#F3F6F4] p-3 text-xs leading-6 text-dashboard-muted dark:bg-slate-900">
            New equipment starts as Unknown. A quick-check determines whether it
            is Ready or Damaged.
          </p>
        )}

        {error && (
          <p role="alert" className="text-[13px] text-dashboard-red">
            {error}
          </p>
        )}

        <footer className="flex justify-end gap-3 border-t border-dashboard-border pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              if (!lock.current) onClose();
            }}
            className="dashboard-btn-secondary"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="dashboard-btn-primary"
          >
            {saving ? "Saving…" : asset ? "Save changes" : "Add equipment"}
          </button>
        </footer>
      </form>
    </HardwareDialog>
  );
}
