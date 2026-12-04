"use client";

import type { ReactNode } from "react";

import {
  CalendarDays,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserRound,
  type LucideIcon
} from "lucide-react";

import toast from "react-hot-toast";

import AccountProfileForm from "@/components/dashboard/account/AccountProfileForm";
import { useAccountProfile } from "@/hooks/account/useAccountProfile";

function dateLabel(value: string | null) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date not available";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function readableLabel(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function Section({
  title,
  icon: Icon,
  children
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface">
      <header className="flex items-center gap-2.5 border-b border-dashboard-border px-5 py-4">
        <Icon size={17} aria-hidden="true" className="text-dashboard-blue" />

        <h2 className="text-[15px] font-semibold">{title}</h2>
      </header>

      <div className="p-5">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-dashboard-muted">{label}</dt>
      <dd className="mt-2 break-words text-[13px] leading-6">{children}</dd>
    </div>
  );
}

export default function AccountProfileContainer() {
  const {
    initialized,
    allowed,
    profile,
    error,
    loading,
    refreshing,
    saving,
    saveError,
    refresh,
    save
  } = useAccountProfile();

  if (!initialized || loading) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading profile…
      </p>
    );
  }

  if (!allowed) {
    return (
      <p role="alert" className="py-10 text-dashboard-muted">
        Sign in to view your profile.
      </p>
    );
  }

  if (!profile) {
    return (
      <section className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5">
        <p role="alert" className="text-sm text-dashboard-red">
          {error || "Your profile is unavailable."}
        </p>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void refresh()}
          className="dashboard-btn-secondary mt-4"
        >
          Try again
        </button>
      </section>
    );
  }

  const name = profile.name?.trim() || "Your account";

  const initials = (profile.name?.trim() || profile.email)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  const admin = profile.roles.includes("admin");
  const operator = profile.roles.includes("operator");
  const client = profile.roles.includes("client");

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">My profile</h1>
          <p className="mt-2 text-sm text-dashboard-muted">
            Manage your personal information and review your account access.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing || saving}
          onClick={() => void refresh()}
          className="dashboard-btn-secondary"
        >
          <RefreshCw
            size={15}
            aria-hidden="true"
            className={refreshing ? "animate-spin" : ""}
          />

          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-dashboard-red-soft p-4 text-sm text-dashboard-red"
        >
          {error}
        </p>
      )}

      <section className="rounded-xl border border-dashboard-border bg-dashboard-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-dashboard-blue-soft text-xl font-semibold text-dashboard-blue"
          >
            {initials}
          </span>

          <div className="min-w-0 flex-1">
            <h2 className="break-words text-xl font-semibold">{name}</h2>

            <p className="mt-1 flex items-center gap-2 break-all text-[13px] text-dashboard-muted">
              <Mail size={14} aria-hidden="true" className="shrink-0" />
              {profile.email}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {profile.roles.map((role) => (
                <span
                  key={role}
                  className="rounded-full bg-dashboard-blue-soft px-2.5 py-1 text-xs font-medium text-dashboard-blue"
                >
                  {readableLabel(role)}
                </span>
              ))}

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  profile.status === "active"
                    ? "bg-dashboard-green-soft text-dashboard-green"
                    : "bg-dashboard-red-soft text-dashboard-red"
                }`}
              >
                {readableLabel(profile.status)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Section title="Personal information" icon={UserRound}>
          <AccountProfileForm
            key={JSON.stringify([profile.id, profile.name, profile.phone])}
            profile={profile}
            busy={saving || refreshing}
            error={saveError}
            onSave={async (input) => {
              const success = await save(input);

              if (success) {
                toast.success("Profile updated.");
              }

              return success;
            }}
          />
        </Section>

        <Section title="Account information" icon={CalendarDays}>
          <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
            <Field label="Login email">{profile.email}</Field>

            <Field label="Account created">
              {dateLabel(profile.account_created_at)}
            </Field>

            <Field label="Account last updated">
              {dateLabel(profile.account_updated_at)}
            </Field>

            <Field label="Profile last updated">
              {dateLabel(profile.profile_updated_at)}
            </Field>

            {operator && (
              <Field label="Operator specialty">
                {profile.operator_type
                  ? readableLabel(profile.operator_type)
                  : "Not assigned"}
              </Field>
            )}
          </dl>

          <p className="mt-5 border-t border-dashboard-border pt-4 text-xs leading-6 text-dashboard-muted">
            Email, roles, account status, and operator specialty are managed
            separately from your personal information.
          </p>
        </Section>
      </div>

      <Section title="Your access" icon={ShieldCheck}>
        <div className="grid gap-4 md:grid-cols-2">
          {admin && (
            <AccessCard title="Administration">
              Your Admin role provides access to administrative management
              screens. Each action remains subject to its workflow rules,
              including closed boxes and shipped materials.
            </AccessCard>
          )}

          {operator && (
            <AccessCard title="Production work">
              Operator actions depend on assignments, specialty, and material
              availability. Your specialty is managed by an administrator.
            </AccessCard>
          )}

          {client && (
            <>
              <AccessCard title="Individual jobs">
                Customer membership grants access to the Individual jobs
                belonging to that Customer.
              </AccessCard>

              <AccessCard title="POV projects">
                POV access requires membership in each project. Customer
                membership alone does not grant POV access.
              </AccessCard>
            </>
          )}
        </div>

        <p className="mt-4 text-xs leading-6 text-dashboard-muted">
          This explains your role permissions. A list of your actual memberships
          will be added when the account access endpoint is ready.
        </p>
      </Section>
    </section>
  );
}

function AccessCard({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg bg-[#F3F6F4] p-4 dark:bg-slate-900">
      <h3 className="text-[13px] font-semibold">{title}</h3>

      <p className="mt-2 text-[13px] leading-6 text-dashboard-muted">
        {children}
      </p>
    </div>
  );
}
