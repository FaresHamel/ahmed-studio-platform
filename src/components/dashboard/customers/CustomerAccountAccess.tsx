"use client";

import { useState } from "react";
import { Link2, UserPlus } from "lucide-react";

import { AccountForm } from "@/components/dashboard/users/AccountForm";

import type { AccountCommand } from "@/lib/users/account-form";
import type { CreateClientAccountInput } from "@/types/user";
import { CustomerAccountPicker } from "./CustomerAccountPicker";

interface CustomerAccountAccessProps {
  linkedUserIds: string[];
  busy: boolean;
  error: string | null;
  onLink: (userId: string) => Promise<void>;
  onCreate: (input: CreateClientAccountInput) => Promise<void>;
  onCancel: () => void;
  onClearError: () => void;
}

type Mode = "existing" | "create";

export default function CustomerAccountAccess({
  linkedUserIds,
  busy,
  error,
  onLink,
  onCreate,
  onCancel,
  onClearError
}: CustomerAccountAccessProps) {
  const [mode, setMode] = useState<Mode>("existing");

  function changeMode(next: Mode) {
    if (busy || next === mode) return;

    onClearError();
    setMode(next);
  }

  async function createAccount(command: AccountCommand) {
    if (command.action !== "create-client") return;

    await onCreate(command.data);
  }

  const options = [
    {
      value: "existing" as const,
      label: "Link existing account",
      icon: Link2
    },
    {
      value: "create" as const,
      label: "Create new account",
      icon: UserPlus
    }
  ];

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Choose how to link an account"
        className="grid grid-cols-1 gap-2 rounded-xl bg-dashboard-hover p-1.5 sm:grid-cols-2"
      >
        {options.map(({ value, label, icon: Icon }) => {
          const selected = mode === value;

          return (
            <button
              key={value}
              type="button"
              disabled={busy}
              aria-pressed={selected}
              onClick={() => changeMode(value)}
              className={`
                inline-flex items-center justify-center gap-2
                rounded-lg px-3 py-3 text-sm font-medium
                transition-colors
                focus-visible:outline-2
                focus-visible:outline-dashboard-focus
                disabled:cursor-not-allowed disabled:opacity-60
                ${
                  selected
                    ? "bg-dashboard-surface text-dashboard-blue shadow-sm"
                    : "text-dashboard-muted hover:text-dashboard-text"
                }
              `}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {mode === "existing" ? (
        <div className="space-y-4">
          <CustomerAccountPicker
            linkedUserIds={linkedUserIds}
            busy={busy}
            onLink={onLink}
          />

          {error && (
            <p role="alert" className="text-sm text-dashboard-red">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-dashboard-muted">
            Create a Client login and automatically link it to this Customer.
            The account will have access to this Customer’s Individual jobs. POV
            access is managed separately.
          </p>

          <AccountForm
            kind="client"
            busy={busy}
            error={error}
            onSubmit={createAccount}
            onCancel={onCancel}
            submitLabel="Create and link account"
          />
        </div>
      )}
    </div>
  );
}
