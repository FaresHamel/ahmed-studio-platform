import type { Page, PageQuery } from "@/types/production-api";

export type RecentModule =
    | "users"
    | "customers"
    | "individual"
    | "pov"
    | "tasks"
    | "documents"
    | "hardware"
    | "tickets";

export interface RecentQuery extends PageQuery {
    module?: RecentModule;
    action?: string;
    from?: string;
    to?: string;
}

export interface RecentChange {
    field: string;
    before: string | null;
    after: string | null;
    kind: "text" | "label" | "hours" | "date";
}

export interface RecentEntry {
    id: string;
    module: RecentModule;
    module_label: string;
    entity_type: string;
    entity_label: string;
    entity_id: string;
    title: string;
    action: string;
    action_label: string;
    at: string;
    author_name: string;
    description: string | null;
    changes: RecentChange[];
    href: string | null;
}

export interface RecentResponse extends Page<RecentEntry> {
    filters: {
        modules: Array<{
            value: RecentModule;
            label: string;
        }>;
        actions: Array<{
            value: string;
            label: string;
        }>;
    };
}