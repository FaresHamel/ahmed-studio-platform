"use client";

import { useId, useState } from "react";

import { RotateCcw, Save } from "lucide-react";

import type {
  AccountProfile,
  UpdateAccountProfileInput
} from "@/types/account";

interface Props {
  profile: AccountProfile;
  busy: boolean;
  error: string | null;
  onSave: (input: UpdateAccountProfileInput) => Promise<boolean>;
}

const inputClass = `
  dashboard-input w-full rounded-lg px-3 py-3 text-sm
  disabled:cursor-not-allowed disabled:opacity-60
`;

export default function AccountProfileForm({
  profile,
  busy,
  error,
  onSave
}: Props) {
  const id = useId();

  const [name, setName] = useState(profile.name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [validation, setValidation] = useState<string | null>(null);

  const changed =
    name.trim() !== (profile.name ?? "") ||
    phone.trim() !== (profile.phone ?? "");

  function reset() {
    setName(profile.name ?? "");
    setPhone(profile.phone ?? "");
    setValidation(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || !changed) return;

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setValidation("Enter a name between 2 and 100 characters.");
      return;
    }

    if (cleanPhone && !/^\+?[0-9 ()-]{6,30}$/.test(cleanPhone)) {
      setValidation("Enter a valid phone number, or leave it empty.");
      return;
    }

    setValidation(null);

    const input: UpdateAccountProfileInput = {};

    if (cleanName !== (profile.name ?? "")) {
      input.name = cleanName;
    }

    if (cleanPhone !== (profile.phone ?? "")) {
      input.phone = cleanPhone;
    }

    await onSave(input);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${id}-name`}
            className="mb-2 block text-[13px] font-medium"
          >
            Full name
          </label>

          <input
            id={`${id}-name`}
            name="name"
            autoComplete="name"
            required
            maxLength={100}
            value={name}
            disabled={busy}
            onChange={(event) => {
              setName(event.target.value);
              setValidation(null);
            }}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor={`${id}-phone`}
            className="mb-2 block text-[13px] font-medium"
          >
            Phone
          </label>

          <input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            value={phone}
            disabled={busy}
            onChange={(event) => {
              setPhone(event.target.value);
              setValidation(null);
            }}
            placeholder="+971..."
            className={inputClass}
          />
        </div>
      </div>

      <div className="rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900">
        <p className="text-xs leading-6 text-dashboard-muted">
          Your name identifies you on assignments, comments, and activity.
          Previous activity may retain the name recorded at that time.
        </p>
      </div>

      {(validation || error) && (
        <p role="alert" className="text-sm text-dashboard-red">
          {validation || error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-dashboard-border pt-5">
        <button
          type="button"
          disabled={busy || !changed}
          onClick={reset}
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
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
