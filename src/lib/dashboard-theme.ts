export type DashboardTheme = "light" | "dark";

export type DashboardThemePreference =
  | DashboardTheme
  | "system";

const STORAGE_KEY = "ahmed-studio-dashboard-theme";
const CHANGE_EVENT = "ahmed-studio-theme-change";

let sessionPreference: DashboardThemePreference | null = null;

export function getThemePreferenceSnapshot(): DashboardThemePreference {
  if (typeof window === "undefined") return "system";

  if (sessionPreference !== null) {
    return sessionPreference;
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (
      saved === "light" ||
      saved === "dark" ||
      saved === "system"
    ) {
      return saved;
    }
  } catch {
    // Use system appearance when storage cannot be read.
  }

  return "system";
}

export function getServerThemePreferenceSnapshot(): DashboardThemePreference {
  return "system";
}

export function getThemeSnapshot(): DashboardTheme {
  const preference = getThemePreferenceSnapshot();

  if (preference !== "system") {
    return preference;
  }

  if (typeof window === "undefined") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function getServerThemeSnapshot(): DashboardTheme {
  return "light";
}

export function subscribeTheme(onChange: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  function onStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      sessionPreference = null;
      onChange();
    }
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  media.addEventListener("change", onChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
    media.removeEventListener("change", onChange);
  };
}

export function setDashboardTheme(
  preference: DashboardThemePreference
) {
  if (typeof window === "undefined") return;

  sessionPreference = preference;

  try {
    window.localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Keep the preference in memory for this session.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function toggleDashboardTheme() {
  setDashboardTheme(
    getThemeSnapshot() === "dark" ? "light" : "dark"
  );
}