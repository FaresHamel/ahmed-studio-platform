"use client";

import { useId, useState, type FormEvent } from "react";

import { RotateCcw, Save } from "lucide-react";
import toast from "react-hot-toast";

import { useCompanySettings } from "@/hooks/settings/useCompanySettings";

import type {
  CompanySettings,
  UpdateCompanySettingsInput
} from "@/types/settings";

function initialValues(settings: CompanySettings): UpdateCompanySettingsInput {
  return {
    studio_name: settings.studio_name,
    address: settings.address ?? "",
    contact_email: settings.contact_email ?? "",
    phone: settings.phone ?? "",
    website: settings.website ?? ""
  };
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date not available";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

export default function CompanySettingsForm() {
  const {
    allowed,
    settings,
    loading,
    refreshing,
    error,
    saving,
    saveError,
    refresh,
    save
  } = useCompanySettings();

  if (!allowed) return null;

  if (loading) {
    return (
      <p role="status" className="text-sm text-dashboard-muted">
        Loading company information…
      </p>
    );
  }

  if (!settings) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-dashboard-red">
          {error || "Company information is unavailable."}
        </p>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void refresh()}
          className="dashboard-btn-secondary"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="space-y-2">
          <p className="text-sm text-dashboard-red">{error}</p>

          <button
            type="button"
            disabled={refreshing || saving}
            onClick={() => void refresh()}
            className="dashboard-btn-secondary"
          >
            Reload saved information
          </button>
        </div>
      )}

      <CompanyEditor
        key={JSON.stringify([settings.updated_at, settings.configured])}
        settings={settings}
        busy={saving || refreshing}
        error={saveError}
        onSave={save}
      />
    </div>
  );
}

interface EditorProps {
  settings: CompanySettings;
  busy: boolean;
  error: string | null;
  onSave: (
    input: UpdateCompanySettingsInput
  ) => Promise<"saved" | "saved-refresh-failed" | false>;
}

function CompanyEditor({ settings, busy, error, onSave }: EditorProps) {
  const id = useId();

  const [values, setValues] = useState<UpdateCompanySettingsInput>(() =>
    initialValues(settings)
  );

  const baseline = initialValues(settings);

  const changed = (
    Object.keys(baseline) as Array<keyof UpdateCompanySettingsInput>
  ).some((field) => values[field].trim() !== baseline[field]);

  function update(field: keyof UpdateCompanySettingsInput, value: string) {
    setValues((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || !changed) return;

    const result = await onSave({
      studio_name: values.studio_name.trim(),
      address: values.address.trim(),
      contact_email: values.contact_email.trim(),
      phone: values.phone.trim(),
      website: values.website.trim()
    });

    if (result === "saved") {
      toast.success("Company information saved.");
    }

    if (result === "saved-refresh-failed") {
      toast.error(
        "Company information was saved, but could not reload. Refresh the page."
      );
    }
  }

  const fields = [
    {
      key: "studio_name",
      label: "Studio name",
      type: "text",
      maxLength: 150,
      required: true
    },
    {
      key: "contact_email",
      label: "Contact email",
      type: "email",
      maxLength: 254,
      required: false
    },
    {
      key: "phone",
      label: "Company phone",
      type: "tel",
      maxLength: 30,
      required: false
    },
    {
      key: "website",
      label: "Website",
      type: "url",
      maxLength: 500,
      required: false
    }
  ] as const;

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="rounded-lg bg-dashboard-hover p-4 text-xs leading-6 text-dashboard-muted">
        These details belong to the studio and are shared across the platform.
        They do not change personal profiles, login emails, or Customer records.
      </div>

      <fieldset disabled={busy} className="space-y-5">
        <legend className="sr-only">Company information</legend>

        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={`${id}-${field.key}`}
                className="mb-2 block text-[13px] font-medium"
              >
                {field.label}
                {field.required && (
                  <span className="text-dashboard-muted"> *</span>
                )}
              </label>

              <input
                id={`${id}-${field.key}`}
                name={field.key}
                type={field.type}
                required={field.required}
                minLength={field.key === "studio_name" ? 2 : undefined}
                maxLength={field.maxLength}
                value={values[field.key]}
                onChange={(event) => update(field.key, event.target.value)}
                placeholder={
                  field.key === "website"
                    ? "https://ahmed-studio.com"
                    : undefined
                }
                className="dashboard-input w-full rounded-lg px-3 py-3 text-sm"
              />
            </div>
          ))}
        </div>

        <div>
          <label
            htmlFor={`${id}-address`}
            className="mb-2 block text-[13px] font-medium"
          >
            Address
          </label>

          <textarea
            id={`${id}-address`}
            name="address"
            rows={3}
            maxLength={1000}
            value={values.address}
            onChange={(event) => update("address", event.target.value)}
            className="dashboard-input w-full resize-y rounded-lg px-3 py-3 text-sm"
          />
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-dashboard-red">
          {error}
        </p>
      )}

      {settings.updated_at && (
        <p className="text-xs leading-6 text-dashboard-muted">
          Last updated {formatDate(settings.updated_at)}
          {settings.updated_by && <> by {settings.updated_by}</>}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-dashboard-border pt-5">
        <button
          type="button"
          disabled={busy || !changed}
          onClick={() => setValues(initialValues(settings))}
          className="dashboard-btn-secondary"
        >
          <RotateCcw size={15} aria-hidden="true" />
          Reset changes
        </button>

        <button
          type="submit"
          disabled={busy || !changed}
          className="dashboard-btn-primary"
        >
          <Save size={15} aria-hidden="true" />
          {busy ? "Saving…" : "Save company information"}
        </button>
      </div>
    </form>
  );
}
