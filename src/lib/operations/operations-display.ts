export const operationsLinks = {
    job: (id: string) =>
        `/dashboard/admin/individual/${encodeURIComponent(id)}`,

    box: (id: string) =>
        `/dashboard/admin/individual/boxes/${encodeURIComponent(id)}`,

    tape: (id: string) =>
        `/dashboard/admin/individual/tapes/${encodeURIComponent(id)}`
};

export function operationsLabel(value: string | null) {
    if (!value) return "Needs review";
    if (value === "qc") return "QC";
    if (value === "on_shelf") return "On shelf";
    if (value === "in_progress") return "In progress";

    return value
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function operationsDate(value: string | null) {
    if (!value) return "Not recorded";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
}