"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { X } from "lucide-react";
import toast from "react-hot-toast";

import { usePovPicker } from "@/hooks/pov/usePovPicker";
import { povError, povName } from "@/lib/pov/display";
import { povService } from "@/services/pov.service";
import { usersService } from "@/services/users.service";
import { useAuthStore } from "@/store/auth.store";

import type { PageQuery, PovContact } from "@/types/production-api";

interface CommonProps {
  projectId: string;
  refreshing: boolean;
  onClose: () => void;
  onUpdated: () => Promise<boolean>;
}

type PovProjectContactModalProps = CommonProps &
  (
    | {
        mode: "link";
        contacts: PovContact[];
      }
    | {
        mode: "remove";
        contact: PovContact;
      }
  );

interface SelectedAccount {
  id: string;
  name: string;
  email: string;
}

function loadClientAccounts(params: PageQuery, signal?: AbortSignal) {
  return usersService.list(
    {
      ...params,
      role: "client"
    },
    signal
  );
}

interface AccountPickerProps {
  contacts: PovContact[];
  disabled: boolean;
  selected: SelectedAccount | null;
  onSelect: (account: SelectedAccount) => void;
}

function AccountPicker({
  contacts,
  disabled,
  selected,
  onSelect
}: AccountPickerProps) {
  const id = useId();
  const accounts = usePovPicker(loadClientAccounts);

  const linkedIds = new Set(contacts.map((contact) => contact.user_id));

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={id} className="mb-2 block text-[13px] font-medium">
          Search Client accounts
        </label>

        <input
          id={id}
          type="search"
          disabled={disabled}
          value={accounts.search}
          onChange={(event) => accounts.setSearch(event.target.value)}
          placeholder="Search by name or email"
          className="dashboard-input min-h-10 w-full px-3 py-2 text-[13px]"
        />
      </div>

      {selected && (
        <div className="rounded-lg bg-dashboard-hover p-3">
          <p className="text-xs text-dashboard-muted">Selected account</p>

          <p className="mt-2 break-words text-[13px] font-medium">
            {povName(selected.name)}
          </p>

          <p className="mt-1 break-words text-xs text-dashboard-muted">
            {selected.email}
          </p>
        </div>
      )}

      <fieldset
        disabled={disabled}
        aria-busy={accounts.loading}
        className="min-w-0 space-y-2"
      >
        <legend className="sr-only">Available Client accounts</legend>

        {accounts.loading ? (
          <p role="status" className="text-xs text-dashboard-muted">
            Loading accounts…
          </p>
        ) : accounts.error ? (
          <div role="alert" className="space-y-3">
            <p className="text-[13px] text-dashboard-red">{accounts.error}</p>

            <button
              type="button"
              onClick={accounts.refresh}
              className="dashboard-btn-secondary"
            >
              Try again
            </button>
          </div>
        ) : accounts.items.length === 0 ? (
          <p className="text-[13px] text-dashboard-muted">
            No Client accounts found.
          </p>
        ) : (
          accounts.items.map((account) => {
            const linked = linkedIds.has(account.id);

            const name =
              account.profiles?.display_name?.trim() || account.email;

            const checked = selected?.id === account.id;

            return (
              <label
                key={account.id}
                className={`
                  flex items-start gap-3 rounded-lg border p-3
                  ${
                    checked
                      ? "border-dashboard-blue bg-dashboard-blue-soft"
                      : "border-dashboard-border"
                  }
                  ${linked ? "opacity-60" : "cursor-pointer"}
                `}
              >
                <input
                  type="radio"
                  name={id}
                  disabled={linked}
                  checked={checked}
                  onChange={() =>
                    onSelect({
                      id: account.id,
                      name,
                      email: account.email
                    })
                  }
                  className="mt-1 size-4 shrink-0 accent-blue-600"
                />

                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[13px] font-medium">
                    {povName(name)}
                  </span>

                  <span className="mt-1 block break-words text-xs text-dashboard-muted">
                    {account.email}
                  </span>

                  {(linked || account.status === "inactive") && (
                    <span className="mt-2 block text-xs text-dashboard-muted">
                      {linked ? "Already linked" : "Inactive account"}
                    </span>
                  )}
                </span>
              </label>
            );
          })
        )}
      </fieldset>

      <nav
        aria-label="Client account search pagination"
        className="flex items-center justify-end gap-3 text-xs"
      >
        <button
          type="button"
          disabled={
            disabled ||
            accounts.loading ||
            Boolean(accounts.error) ||
            accounts.page <= 1
          }
          onClick={() => accounts.setPage(accounts.page - 1)}
          className="dashboard-btn-secondary"
        >
          Previous
        </button>

        <span className="text-dashboard-muted">
          {accounts.page} / {accounts.totalPages}
        </span>

        <button
          type="button"
          disabled={
            disabled ||
            accounts.loading ||
            Boolean(accounts.error) ||
            accounts.page >= accounts.totalPages
          }
          onClick={() => accounts.setPage(accounts.page + 1)}
          className="dashboard-btn-secondary"
        >
          Next
        </button>
      </nav>
    </div>
  );
}

export default function PovProjectContactModal(
  props: PovProjectContactModalProps
) {
  const id = useId();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const mounted = useRef(false);
  const saveLock = useRef(false);

  const [selected, setSelected] = useState<SelectedAccount | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const removing = props.mode === "remove";

  const selectedAlreadyLinked =
    props.mode === "link" &&
    Boolean(
      selected &&
        props.contacts.some((contact) => contact.user_id === selected.id)
    );

  useEffect(() => {
    mounted.current = true;

    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      mounted.current = false;
      dialog?.close();
    };
  }, []);

  function close() {
    if (saveLock.current) return;
    props.onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const actor = useAuthStore.getState().user;

    if (
      saveLock.current ||
      props.refreshing ||
      !actor?.roles.includes("admin")
    ) {
      return;
    }

    setError(null);

    if (props.mode === "link") {
      if (!selected) {
        setError("Select a Client account.");
        return;
      }

      if (selectedAlreadyLinked) {
        setError("This account already has project access.");
        return;
      }
    }

    const actorId = actor.id;

    function isCurrentAccount() {
      const current = useAuthStore.getState().user;

      return (
        mounted.current &&
        current?.id === actorId &&
        Boolean(current?.roles.includes("admin"))
      );
    }

    saveLock.current = true;
    setSaving(true);

    try {
      try {
        if (props.mode === "remove") {
          await povService.removeContact(props.projectId, props.contact.id);
        } else if (selected) {
          await povService.addContact(props.projectId, selected.id);
        }
      } catch (failure) {
        if (isCurrentAccount()) {
          setError(povError(failure, "Could not update project access."));
        }
        return;
      }

      if (!isCurrentAccount()) return;

      toast.success(
        removing ? "Project access removed." : "Account linked to project."
      );

      let refreshed = false;

      try {
        refreshed = await props.onUpdated();
      } catch {
        // Access was updated; refresh failure is separate.
      }

      if (!isCurrentAccount()) return;

      if (!refreshed) {
        toast.error(
          "Access updated, but some project information could not refresh."
        );
      }

      props.onClose();
    } finally {
      saveLock.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="
        m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg
        overflow-y-auto rounded-xl border border-dashboard-border
        bg-dashboard-surface p-0 text-dashboard-text shadow-xl
        backdrop:bg-black/45
      "
    >
      <header className="flex items-start justify-between gap-4 border-b border-dashboard-border px-5 py-4">
        <h2 id={`${id}-title`} className="text-[15px] font-semibold">
          {removing ? "Remove project access" : "Link account"}
        </h2>

        <button
          type="button"
          disabled={saving}
          onClick={close}
          aria-label="Close project access modal"
          className="rounded-lg p-2 text-dashboard-muted hover:bg-dashboard-hover disabled:opacity-40"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={(event) => void submit(event)}>
        <div className="space-y-5 p-5">
          <p
            id={`${id}-description`}
            className="text-[13px] leading-6 text-dashboard-muted"
          >
            {removing
              ? "Remove this account’s membership from this POV project. Its login account and Customer memberships are kept."
              : "Choose an existing Client account to grant access to this POV project only."}
          </p>

          {props.mode === "remove" ? (
            <div className="rounded-lg bg-dashboard-hover p-4">
              <p className="break-words text-[13px] font-medium">
                {povName(
                  props.contact.users.profiles?.display_name ||
                    props.contact.users.email
                )}
              </p>

              <p className="mt-2 break-words text-xs text-dashboard-muted">
                {props.contact.users.email}
              </p>

              <p className="mt-3 text-xs leading-5 text-dashboard-muted">
                Admin accounts retain their role-based access.
              </p>
            </div>
          ) : (
            <AccountPicker
              contacts={props.contacts}
              disabled={saving || props.refreshing}
              selected={selected}
              onSelect={(account) => {
                setSelected(account);
                setError(null);
              }}
            />
          )}

          {error && (
            <p role="alert" className="text-[13px] text-dashboard-red">
              {error}
            </p>
          )}
        </div>

        <footer className="flex justify-end gap-3 border-t border-dashboard-border px-5 py-4">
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
            disabled={
              saving ||
              props.refreshing ||
              (!removing && (!selected || selectedAlreadyLinked))
            }
            className={
              removing
                ? "dashboard-btn-secondary text-dashboard-red"
                : "dashboard-btn-primary"
            }
          >
            {saving ? "Saving…" : removing ? "Remove access" : "Link account"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
