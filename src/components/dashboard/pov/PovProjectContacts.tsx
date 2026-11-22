"use client";

import { useState } from "react";
import { UserPlus, UserMinus, UsersRound } from "lucide-react";

import { povName } from "@/lib/pov/display";
import { useAuthStore } from "@/store/auth.store";

import { PovSection } from "./PovDetailsLayout";
import PovProjectContactModal from "./PovProjectContactModal";

import type { PovContact } from "@/types/production-api";

interface PovProjectContactsProps {
  projectId: string;
  contacts: PovContact[];
  refreshing: boolean;
  onUpdated: () => Promise<boolean>;
}

type SelectedAction =
  | {
      scope: string;
      mode: "link";
    }
  | {
      scope: string;
      mode: "remove";
      contact: PovContact;
    };

export default function PovProjectContacts({
  projectId,
  contacts,
  refreshing,
  onUpdated
}: PovProjectContactsProps) {
  const accountId = useAuthStore((state) => state.user?.id);

  const isAdmin = useAuthStore((state) =>
    Boolean(state.user?.roles.includes("admin"))
  );

  const [selected, setSelected] = useState<SelectedAction | null>(null);

  const scope = JSON.stringify([projectId, accountId]);

  const active =
    selected?.scope === scope && isAdmin && Boolean(accountId)
      ? selected
      : null;

  const blocked = refreshing || Boolean(active);

  return (
    <PovSection
      title="Project access"
      icon={UsersRound}
      action={
        isAdmin ? (
          <button
            type="button"
            disabled={blocked}
            onClick={() => setSelected({ scope, mode: "link" })}
            className="dashboard-btn-primary"
          >
            <UserPlus size={14} aria-hidden="true" />
            Link account
          </button>
        ) : undefined
      }
    >
      <p className="mb-5 text-xs leading-5 text-dashboard-muted">
        These accounts can access this POV project. Customer account membership
        does not automatically grant POV access.
      </p>

      <ul className="space-y-3">
        {contacts.map((contact) => {
          const name =
            contact.users.profiles?.display_name?.trim() || contact.users.email;

          return (
            <li
              key={contact.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashboard-border p-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-dashboard-blue-soft text-[13px] font-semibold text-dashboard-blue"
                >
                  {name.charAt(0).toLocaleUpperCase()}
                </span>

                <div className="min-w-0">
                  <p className="break-words text-[13px] font-medium">
                    {povName(name)}
                  </p>

                  <p className="mt-1 break-words text-xs text-dashboard-muted">
                    {contact.users.email}
                  </p>
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  disabled={blocked}
                  onClick={() =>
                    setSelected({
                      scope,
                      mode: "remove",
                      contact
                    })
                  }
                  aria-label={`Remove project access for ${name}`}
                  className="dashboard-btn-secondary text-dashboard-red"
                >
                  <UserMinus size={14} aria-hidden="true" />
                  Remove access
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {contacts.length === 0 && (
        <p className="text-[13px] text-dashboard-muted">
          No accounts linked. Admins can still manage this project.
        </p>
      )}

      {active?.mode === "link" && (
        <PovProjectContactModal
          key={`${scope}-link`}
          mode="link"
          projectId={projectId}
          contacts={contacts}
          refreshing={refreshing}
          onClose={() => setSelected(null)}
          onUpdated={onUpdated}
        />
      )}

      {active?.mode === "remove" && (
        <PovProjectContactModal
          key={`${scope}-${active.contact.id}`}
          mode="remove"
          projectId={projectId}
          contact={active.contact}
          refreshing={refreshing}
          onClose={() => setSelected(null)}
          onUpdated={onUpdated}
        />
      )}
    </PovSection>
  );
}
