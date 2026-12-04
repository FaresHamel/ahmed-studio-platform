"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import ChangePasswordForm from "@/components/dashboard/account/ChangePasswordForm";
import {
  Check,
  Laptop,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
    KeyRound,
    Mail,
  Building2,
    UserRound,
  type LucideIcon
} from "lucide-react";

import toast from "react-hot-toast";
import ChangeEmailForm from "@/components/dashboard/account/ChangeEmailForm";
import { useAccountProfile } from "@/hooks/account/useAccountProfile";
import { authService } from "@/services/auth.service";
import CompanySettingsForm from "@/components/dashboard/account/CompanySettingsForm";
import {
  getServerThemePreferenceSnapshot,
  getThemePreferenceSnapshot,
  setDashboardTheme,
  subscribeTheme,
  type DashboardThemePreference
} from "@/lib/dashboard-theme";

const APPEARANCES: Array<{
  value: DashboardThemePreference;
  label: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    value: "light",
    label: "Light",
    description: "Use the light dashboard appearance.",
    icon: Sun
  },
  {
    value: "dark",
    label: "Dark",
    description: "Use the dark dashboard appearance.",
    icon: Moon
  },
  {
    value: "system",
    label: "System",
    description: "Follow your device’s appearance.",
    icon: Laptop
  }
];

function label(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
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

function SettingsSection({
  title,
  description,
  icon: Icon,
  children
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-dashboard-border bg-dashboard-surface">
      <header className="border-b border-dashboard-border px-5 py-4">
        <h2 className="flex items-center gap-2.5 text-[15px] font-semibold">
          <Icon size={17} aria-hidden="true" className="text-dashboard-blue" />

          {title}
        </h2>

        <p className="mt-2 text-[13px] leading-6 text-dashboard-muted">
          {description}
        </p>
      </header>

      <div className="p-5">{children}</div>
    </section>
  );
}

function AccountField({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-dashboard-muted">{title}</dt>

      <dd className="mt-2 break-words text-[13px] leading-6">{children}</dd>
    </div>
  );
}

export default function AccountSettingsContainer() {
  const router = useRouter();

  const { initialized, allowed, profile, loading, error, refreshing, refresh } =
    useAccountProfile();

  const preference = useSyncExternalStore(
    subscribeTheme,
    getThemePreferenceSnapshot,
    getServerThemePreferenceSnapshot
  );

  const logoutLock = useRef(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    if (logoutLock.current) return;

    logoutLock.current = true;
    setLoggingOut(true);

    try {
      await authService.logout();
      toast.success("Logged out successfully.");
    } catch {
      toast.error(
        "Signed out locally. Server sign-out failed; retry when connected."
      );
    } finally {
      router.replace("/login");
    }
  }

  if (!initialized) {
    return (
      <p role="status" className="py-10 text-dashboard-muted">
        Loading settings…
      </p>
    );
  }

  if (!allowed) {
    return (
      <p className="py-10 text-dashboard-muted">
        Sign in to manage your settings.
      </p>
    );
  }

  const admin = profile?.roles.includes("admin");
  const operator = profile?.roles.includes("operator");
  const client = profile?.roles.includes("client");

  return (
    <section dir="ltr" className="min-w-0 space-y-6 text-dashboard-text">
      <header>
        <h1 className="text-2xl font-semibold">Settings</h1>

        <p className="mt-2 text-sm text-dashboard-muted">
          Manage your dashboard appearance and review your account.
        </p>
      </header>

      <SettingsSection
        title="Appearance"
        description="Choose how your dashboard looks."
        icon={Palette}
      >
        <fieldset disabled={loggingOut}>
          <legend className="sr-only">Dashboard appearance</legend>

          <div className="grid gap-3 sm:grid-cols-3">
            {APPEARANCES.map((option) => {
              const Icon = option.icon;
              const selected = preference === option.value;

              return (
                <label
                  key={option.value}
                  className={`
                    relative flex cursor-pointer flex-col
                    rounded-xl border p-4 transition-colors
                    ${
                      selected
                        ? "border-dashboard-blue bg-dashboard-blue-soft"
                        : "border-dashboard-border hover:bg-dashboard-hover"
                    }
                  `}
                >
                  <input
                    type="radio"
                    name="dashboard-appearance"
                    value={option.value}
                    checked={selected}
                    onChange={() => setDashboardTheme(option.value)}
                    className="peer sr-only"
                  />

                  <span
                    aria-hidden="true"
                    className="
                      pointer-events-none absolute inset-0 rounded-xl
                      peer-focus-visible:outline-2
                      peer-focus-visible:outline-offset-2
                      peer-focus-visible:outline-dashboard-focus
                    "
                  />

                  <span className="flex items-center justify-between gap-3">
                    <Icon
                      size={21}
                      aria-hidden="true"
                      className={
                        selected
                          ? "text-dashboard-blue"
                          : "text-dashboard-muted"
                      }
                    />

                    {selected && (
                      <Check
                        size={17}
                        aria-hidden="true"
                        className="text-dashboard-blue"
                      />
                    )}
                  </span>

                  <span className="mt-4 text-sm font-semibold">
                    {option.label}
                  </span>

                  <span className="mt-1 text-xs leading-6 text-dashboard-muted">
                    {option.description}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <p className="mt-4 text-xs leading-6 text-dashboard-muted">
          Changes apply immediately and are remembered in this browser. Using
          the top-bar theme toggle selects Light or Dark explicitly.
        </p>
      </SettingsSection>

      <SettingsSection
        title="Account details"
        description="Your login identity and account information."
        icon={UserRound}
      >
        {loading ? (
          <p role="status" className="text-sm text-dashboard-muted">
            Loading account information…
          </p>
        ) : error && !profile ? (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-dashboard-red">
              {error}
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
        ) : profile ? (
          <>
            {error && (
              <p role="alert" className="mb-4 text-sm text-dashboard-red">
                {error}
              </p>
            )}

            <dl className="grid gap-5 sm:grid-cols-2">
              <AccountField title="Full name">
                {profile.name || "Not recorded"}
              </AccountField>

              <AccountField title="Login email">{profile.email}</AccountField>

              <AccountField title="Phone">
                {profile.phone || "Not recorded"}
              </AccountField>

              <AccountField title="Roles">
                {profile.roles.map(label).join(", ")}
              </AccountField>

              <AccountField title="Account status">
                {label(profile.status)}
              </AccountField>

              <AccountField title="Account created">
                {formatDate(profile.account_created_at)}
              </AccountField>

              {operator && (
                <AccountField title="Operator specialty">
                  {profile.operator_type
                    ? label(profile.operator_type)
                    : "Not assigned"}
                </AccountField>
              )}
            </dl>

            <div className="mt-5 border-t border-dashboard-border pt-5">
              <Link
                href="/dashboard/profile"
                className="dashboard-btn-secondary inline-flex items-center gap-2"
              >
                <UserRound size={15} aria-hidden="true" />
                Edit personal information
              </Link>
            </div>
          </>
        ) : null}
      </SettingsSection>

      {profile && (
        <SettingsSection
          title="Permissions"
          description="Access is controlled by your roles and memberships."
          icon={ShieldCheck}
        >
          <ul className="space-y-3 text-[13px] leading-6 text-dashboard-muted">
            {admin && (
              <li>
                Admin access covers management screens. Production and equipment
                actions still follow their workflow rules.
              </li>
            )}

            {operator && (
              <li>
                Operator production access depends on assignments and specialty.
                An administrator manages your specialty.
              </li>
            )}

            {client && (
              <>
                <li>
                  Customer membership grants access to that Customer’s
                  Individual jobs.
                </li>

                <li>POV projects require separate project membership.</li>
              </>
            )}

            <li>
              Personal settings do not change roles, account status,
              assignments, or memberships.
            </li>
          </ul>
        </SettingsSection>
      )}
      {profile && (
        <SettingsSection
          title="Change login email"
          description="Verify a new email before replacing your current login email."
          icon={Mail}
        >
          <ChangeEmailForm
            key={JSON.stringify([profile.id, profile.email])}
            currentEmail={profile.email}
          />
        </SettingsSection>
      )}
      <SettingsSection
        title="Change password"
        description="Verify your current password and choose a new one."
        icon={KeyRound}
      >
        <ChangePasswordForm />
      </SettingsSection>
      {admin && (
        <SettingsSection
          title="Company information"
          description="Manage the studio’s shared contact and business details."
          icon={Building2}
        >
          <CompanySettingsForm />
        </SettingsSection>
      )}
      <SettingsSection
        title="Sign out"
        description="Sign out of the dashboard on this browser."
        icon={LogOut}
      >
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void logout()}
          className="dashboard-btn-secondary inline-flex items-center gap-2 text-dashboard-red"
        >
          <LogOut size={15} aria-hidden="true" />
          {loggingOut ? "Signing out…" : "Log out"}
        </button>
      </SettingsSection>
    </section>
  );
}
