export type HardwareStatus =
    | "unknown"
    | "ready"
    | "in_system"
    | "damaged"
    | "for_site_test"
    | "need_site_test"
    | "for_parts";

export interface HardwareAsset {
    id: string;
    part_name: string;
    part_number: string;
    serial_number: string;
    device_type: string;
    device_kind: string | null;
    supported_formats: unknown;
    status: string;
    barcode: string | null;
    manufacturer: string | null;
    condition: string | null;
    warranty_months: number | null;
    warranty_start: string | null;
    photo_url: string | null;
    fix_space: string | null;
    complaint: string | null;
    site_test_note: string | null;
    location: string | null;

    // Prisma Decimal values are returned as strings.
    operation_hours_base: string;
    in_system_since: string | null;
    last_routine_hours: string;
    last_routine_1000_hours: string;
    annual_last_routine_at: string | null;

    note: string | null;
    events: unknown;
    created_by: string;
    created_at: string;
    updated_at: string;
    archived_at: string | null;
    archive_reason: string | null;
    enabled_routines: string[];
    annual_routine_start_at: string | null;
}

export interface HardwareInput {
    part_name: string;
    part_number: string;
    serial_number: string;
    device_type: string;
    device_kind?: string | null;
    manufacturer?: string | null;
    barcode?: string | null;
    condition?: "new" | "used";
    supported_formats?: string[];
    warranty_months?: number | null;
    warranty_start?: string | null;
    photo_url?: string | null;
    location?: string | null;
    note?: string | null;
}

export interface HardwareFilters {
    status?: string;
    device_type?: string;
    scope?: "active" | "archived" | "all";
    warranty?: "not_configured" | "not_started" | "active" | "expired";
}

export interface HardwareActivityEntry {
    id: string;
    action: string;
    at: string;
    author_name: string;
    old_value: unknown;
    new_value: unknown;
}

export interface HardwareActivityResponse {
    data: HardwareActivityEntry[];
    has_more: boolean;
}

export interface HardwareComment {
    id: string;
    asset_id: string;
    author_id: string | null;
    author_name: string;
    author_email: string;
    text: string;
    created_at: string;
}

export interface HardwareCheckItem {
    label: string;
    passed: boolean;
}

export interface HardwareQuickCheckInput {
    checklist: HardwareCheckItem[];
    notes: string;
}

export interface HardwareCheck {
    id: string;
    asset_id: string;
    check_type: string;
    status: string;
    result: string | null;
    checklist_results: unknown;
    notes: string | null;
    started_at: string | null;
    completed_at: string | null;
    operation_hours: string | null;
    created_by_name: string;
    completed_by_name: string | null;
    created_at: string;
}

export interface HardwareQuickCheckResponse {
    asset: HardwareAsset;
    check: HardwareCheck;
}

export interface HardwareOperationHours {
    asset_id: string;
    server_now: string;
    counting: boolean;
    operation_hours_base: string;
    in_system_since: string | null;
    operation_hours_total: string;
}