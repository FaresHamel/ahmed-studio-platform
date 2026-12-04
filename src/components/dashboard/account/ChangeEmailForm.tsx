"use client";

import { useId, useState, type FormEvent } from "react";

import { ArrowLeft, Check, Send } from "lucide-react";
import toast from "react-hot-toast";

import { useChangeEmail } from "@/hooks/account/useChangeEmail";

interface Props {
  currentEmail: string;
}

const inputClass = "dashboard-input w-full rounded-lg px-3 py-3 text-sm";

export default function ChangeEmailForm({ currentEmail }: Props) {
  const id = useId();

  const {
    busy,
    pending,
    error,
    clearError,
    requestCode,
    confirmCode,
    startAgain
  } = useChangeEmail();

  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const success = await requestCode({
      newEmail,
      currentPassword: password
    });

    if (success) {
      setPassword("");
      setCode("");
      toast.success("Verification code generated.");
    }
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const success = await confirmCode(code);

    if (success) {
      setNewEmail("");
      setPassword("");
      setCode("");

      toast.success("Email changed. You are still signed in.");
    }
  }

  if (pending) {
    return (
      <form onSubmit={confirm} className="space-y-5">
        <div className="rounded-lg bg-dashboard-hover p-4">
          <p className="text-[13px] leading-6">
            Enter the verification code for{" "}
            <strong className="break-all">{pending.pending_email}</strong>.
          </p>

          <p className="mt-2 text-xs leading-6 text-dashboard-muted">
            Your login email remains unchanged until confirmation. The code
            expires after 10 minutes.
          </p>
        </div>

        <div className="max-w-sm">
          <label
            htmlFor={`${id}-code`}
            className="mb-2 block text-[13px] font-medium"
          >
            Verification code
          </label>

          <input
            id={`${id}-code`}
            name="verificationCode"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            disabled={busy}
            value={code}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6));

              clearError();
            }}
            className={`${inputClass} tracking-[0.3em]`}
            placeholder="000000"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-dashboard-red">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashboard-border pt-5">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              startAgain();
              setCode("");
              setPassword("");
            }}
            className="dashboard-btn-secondary"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Change email or request another code
          </button>

          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="dashboard-btn-primary"
          >
            <Check size={15} aria-hidden="true" />
            {busy ? "Confirming…" : "Confirm email change"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={request} className="space-y-5">
      <p className="break-all text-[13px] leading-6 text-dashboard-muted">
        Current login email:{" "}
        <span className="font-medium text-dashboard-text">{currentEmail}</span>
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${id}-email`}
            className="mb-2 block text-[13px] font-medium"
          >
            New email
          </label>

          <input
            id={`${id}-email`}
            name="newEmail"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            disabled={busy}
            value={newEmail}
            onChange={(event) => {
              setNewEmail(event.target.value);
              clearError();
            }}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor={`${id}-password`}
            className="mb-2 block text-[13px] font-medium"
          >
            Current password
          </label>

          <input
            id={`${id}-password`}
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            disabled={busy}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearError();
            }}
            className={inputClass}
          />
        </div>
      </div>

      <p className="text-xs leading-6 text-dashboard-muted">
        This changes your login email. Customer and project contact information
        stays separate.
      </p>

      {error && (
        <p role="alert" className="text-sm text-dashboard-red">
          {error}
        </p>
      )}

      <div className="flex justify-end border-t border-dashboard-border pt-5">
        <button
          type="submit"
          disabled={busy || !newEmail.trim() || !password}
          className="dashboard-btn-primary"
        >
          <Send size={15} aria-hidden="true" />
          {busy ? "Requesting code…" : "Request verification code"}
        </button>
      </div>
    </form>
  );
}
