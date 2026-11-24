export interface StudioDocument {
    id: string;
    name: string;
    section: string;
    category: string;

    device_name: string | null;
    part_number: string | null;
    keywords: string | null;
    summary: string | null;
    pdf_url: string | null;
    icon: string | null;

    proc_type: string | null;
    format: string | null;
    hw: string | null;

    report_date: string | null;
    report_type: string | null;
    project: string | null;

    created_by: string | null;
    created_at: string;

    users: {
        id: string;
        email: string;
        profiles: {
            display_name: string | null;
        } | null;
    } | null;
}

export interface DocumentInput {
    name: string;
    section?: string;
    category?: string;

    device_name?: string | null;
    part_number?: string | null;
    keywords?: string | null;
    summary?: string | null;
    pdf_url?: string | null;

    proc_type?: string | null;
    format?: string | null;
    hw?: string | null;

    report_date?: string | null;
    report_type?: string | null;
    project?: string | null;
}

export interface DocumentActivityEntry {
    id: string;
    action: string;
    at: string;
    author_name: string;
    old_value: unknown;
    new_value: unknown;
}

export interface DocumentActivityResponse {
    data: DocumentActivityEntry[];
    has_more: boolean;
}