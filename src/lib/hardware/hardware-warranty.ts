export type WarrantyState =
    | "not_configured"
    | "not_started"
    | "active"
    | "expired";

export interface HardwareWarranty {
    state: WarrantyState;
    label: string;
    startsOn: string | null;
    expiresOn: string | null;
    daysRemaining: number | null;
    className: string;
}

const DAY = 86_400_000;

function utcDay(value: Date) {
    return Date.UTC(
        value.getUTCFullYear(),
        value.getUTCMonth(),
        value.getUTCDate()
    );
}

export function hardwareWarranty(
    start: string | null,
    months: number | null,
    asOf: Date
): HardwareWarranty {
    const empty: HardwareWarranty = {
        state: "not_configured",
        label: "Not configured",
        startsOn: null,
        expiresOn: null,
        daysRemaining: null,
        className: "bg-dashboard-hover text-dashboard-muted"
    };

    if (
        !start ||
        months === null ||
        !Number.isInteger(months) ||
        months < 0
    ) {
        return empty;
    }

    const dateText = start.slice(0, 10);
    const startDate = new Date(`${dateText}T00:00:00.000Z`);

    if (
        Number.isNaN(startDate.getTime()) ||
        startDate.toISOString().slice(0, 10) !== dateText ||
        Number.isNaN(asOf.getTime())
    ) {
        return empty;
    }

    // Clamp to the final day of the target month.
    // For example: 31 January + 1 month → 28/29 February.
    const targetMonth = new Date(
        Date.UTC(
            startDate.getUTCFullYear(),
            startDate.getUTCMonth() + months,
            1
        )
    );

    const lastDay = new Date(
        Date.UTC(
            targetMonth.getUTCFullYear(),
            targetMonth.getUTCMonth() + 1,
            0
        )
    ).getUTCDate();

    const expiry = new Date(
        Date.UTC(
            targetMonth.getUTCFullYear(),
            targetMonth.getUTCMonth(),
            Math.min(startDate.getUTCDate(), lastDay)
        )
    );

    const today = utcDay(asOf);
    const startsOn = startDate.toISOString().slice(0, 10);
    const expiresOn = expiry.toISOString().slice(0, 10);

    if (today < startDate.getTime()) {
        return {
            state: "not_started",
            label: "Not started",
            startsOn,
            expiresOn,
            daysRemaining: null,
            className: "bg-dashboard-blue-soft text-dashboard-blue"
        };
    }

    // Expiry is exclusive: coverage ends when this date begins.
    if (today >= expiry.getTime()) {
        return {
            state: "expired",
            label: "Expired",
            startsOn,
            expiresOn,
            daysRemaining: 0,
            className: "bg-dashboard-red-soft text-dashboard-red"
        };
    }

    return {
        state: "active",
        label: "Active",
        startsOn,
        expiresOn,
        daysRemaining: Math.ceil((expiry.getTime() - today) / DAY),
        className: "bg-dashboard-green-soft text-dashboard-green"
    };
}