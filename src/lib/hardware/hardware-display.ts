export const HARDWARE_STATUSES = [
    {
        value: "unknown",
        label: "Unknown",
        className: "bg-dashboard-hover text-dashboard-muted"
    },
    {
        value: "ready",
        label: "Ready",
        className: "bg-dashboard-green-soft text-dashboard-green"
    },
    {
        value: "in_system",
        label: "In the System",
        className: "bg-dashboard-blue-soft text-dashboard-blue"
    },
    {
        value: "damaged",
        label: "Damaged",
        className: "bg-dashboard-red-soft text-dashboard-red"
    },
    {
        value: "for_site_test",
        label: "For Site Test",
        className: "bg-dashboard-purple-soft text-dashboard-purple"
    },
    {
        value: "need_site_test",
        label: "Need Site Test",
        className: "bg-dashboard-amber-soft text-dashboard-amber"
    },
    {
        value: "for_parts",
        label: "For Parts",
        className: "bg-dashboard-orange-soft text-dashboard-orange"
    }
] as const;

export function hardwareStatus(value: string) {
    if (value === "working") {
        return {
            label: "Needs initial check",
            className:
                "bg-dashboard-amber-soft text-dashboard-amber"
        };
    }

    const status = HARDWARE_STATUSES.find(
        (item) => item.value === value
    );

    return (
        status ?? {
            label: value.replace(/_/g, " "),
            className: "bg-dashboard-hover text-dashboard-muted"
        }
    );
}

export function hardwareDate(
    value: string | null | undefined,
    dateOnly = false
) {
    if (!value) return "Not recorded";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date not available";
    }

    return new Intl.DateTimeFormat(
        "en-GB",
        dateOnly
            ? {
                dateStyle: "medium",
                timeZone: "UTC"
            }
            : {
                dateStyle: "medium",
                timeStyle: "short"
            }
    ).format(date);
}

export function hardwareFormats(value: unknown): string[] {
    if (!Array.isArray(value)) return [];

    return value.filter(
        (item): item is string =>
            typeof item === "string" && item.trim().length > 0
    );
}

export function hardwareHours(value: string | undefined) {
    if (value === undefined) return "Unavailable";

    const number = Number(value);

    if (!Number.isFinite(number)) return "Unavailable";

    return `${new Intl.NumberFormat("en-GB", {
        maximumFractionDigits: 2
    }).format(number)} h`;
}

export function hardwareHttpUrl(
    value: string | null | undefined
): string | null {
    if (!value) return null;

    try {
        const url = new URL(value);

        return ["http:", "https:"].includes(url.protocol)
            ? url.href
            : null;
    } catch {
        return null;
    }
}