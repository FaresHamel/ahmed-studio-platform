"use client";

import { useId, useState, type FormEvent } from "react";

import { Eye, EyeOff, KeyRound } from "lucide-react";
import toast from "react-hot-toast";

import { useChangePassword } from "@/hooks/account/useChangePassword";

export default function ChangePasswordForm() {
  const id = useId();

  const { busy, error, clearError, submit } = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const success = await submit({
      currentPassword,
      newPassword,
      confirmPassword: confirmation
    });

    if (!success) return;

    setCurrentPassword("");
    setNewPassword("");
    setConfirmation("");

    toast.success("Password changed. You are still signed in.");
  }

  const fields = [
    {
      key: "current",
      label: "Current password",
      value: currentPassword,
      update: setCurrentPassword,
      autoComplete: "current-password"
    },
    {
      key: "new",
      label: "New password",
      value: newPassword,
      update: setNewPassword,
      autoComplete: "new-password"
    },
    {
      key: "confirm",
      label: "Confirm new password",
      value: confirmation,
      update: setConfirmation,
      autoComplete: "new-password"
    }
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        {fields.map((field) => (
          <div key={field.key}>
            <label
              htmlFor={`${id}-${field.key}`}
              className="mb-2 block text-[13px] font-medium"
            >
              {field.label}
            </label>

            <input
              id={`${id}-${field.key}`}
              name={field.key}
              type={visible ? "text" : "password"}
              autoComplete={field.autoComplete}
              required
              disabled={busy}
              value={field.value}
              onChange={(event) => {
                field.update(event.target.value);
                clearError();
              }}
              className="dashboard-input w-full rounded-lg px-3 py-3 text-sm"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-6 text-dashboard-muted">
          Use at least 8 characters. You will remain signed in after saving.
        </p>

        <button
          type="button"
          disabled={busy}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          className="inline-flex items-center gap-2 rounded px-2 py-1 text-xs text-dashboard-muted hover:text-dashboard-text focus-visible:outline-2 focus-visible:outline-dashboard-focus"
        >
          {visible ? (
            <EyeOff size={15} aria-hidden="true" />
          ) : (
            <Eye size={15} aria-hidden="true" />
          )}

          {visible ? "Hide passwords" : "Show passwords"}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-dashboard-red">
          {error}
        </p>
      )}

      <div className="flex justify-end border-t border-dashboard-border pt-5">
        <button
          type="submit"
          disabled={busy || !currentPassword || !newPassword || !confirmation}
          className="dashboard-btn-primary"
        >
          <KeyRound size={15} aria-hidden="true" />

          {busy ? "Changing password…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
