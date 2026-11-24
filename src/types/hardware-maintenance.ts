import type {
    HardwareAsset,
    HardwareCheckItem
} from "@/types/hardware";

export type HardwareRoutine =
    | "head_100"
    | "tape_path_1000"
    | "annual";

export const HARDWARE_ROUTINE_OPTIONS: Array<{
    value: HardwareRoutine;
    label: string;
}> = [
        { value: "head_100", label: "Head routine — 100 hours" },
        { value: "tape_path_1000", label: "Tape-path routine — 1,000 hours" },
        { value: "annual", label: "Annual routine — 365 days" }
    ];

export function routineLabel(value: string) {
    return (
        HARDWARE_ROUTINE_OPTIONS.find((item) => item.value === value)?.label ??
        value
    );
}

export interface HardwareMaintenanceRoutine {
    routine_type: HardwareRoutine;

    due: boolean;
    warning: boolean;
    progress_percent: number | null;

    due_at: string | null;
    due_hours: string | null;
    remaining_hours: string | null;
    remaining_days: number | null;

    eligible: boolean;
    snoozed: boolean;
    snoozed_until: string | null;

    reminder_active: boolean;
    warning_active: boolean;

    template: {
        id: string;
        checklist: string[];
    } | null;
}

export interface HardwareMaintenanceStatus {
    asset_id: string;
    server_now: string;
    operation_hours: string;
    enabled_routines: HardwareRoutine[];
    annual_routine_start_at: string | null;
    routines: HardwareMaintenanceRoutine[];
}

export interface HardwareMaintenanceCompletion {
    id: string;
    hardware_asset_id: string | null;
    asset_id: string;
    routine_type: string;
    completed_by: string;
    completed_by_name: string | null;
    completed_by_email: string | null;
    operation_hours: string | null;
    checklist_snapshot: unknown;
    checklist_results: unknown;
    notes: string | null;
    started_at: string | null;
    completed_at: string;
    result: string | null;
}

export interface HardwareMaintenanceHistory {
    data: HardwareMaintenanceCompletion[];
    has_more: boolean;
}

export interface HardwareMaintenanceConfiguration {
    enabled_routines: HardwareRoutine[];
    annual_routine_start_at?: string | null;
    reason: string;
}

export interface HardwareMaintenanceTemplateInput {
    device_type: string;
    routine_type: HardwareRoutine;
    checklist: string[];
}

export interface HardwareMaintenanceCompleteInput {
    checklist: HardwareCheckItem[];
    notes: string;
}

export interface HardwareMaintenanceCompleteResponse {
    asset: HardwareAsset;
    completion: HardwareMaintenanceCompletion;
}