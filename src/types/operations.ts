import type {
    Page,
    PageQuery
} from "@/types/production-api";

export type OperationsView =
    | "running"
    | "paused"
    | "overdue"
    | "unassigned"
    | "shipping";

export interface OperationsJob {
    id: string;
    inv_no: string;
    name: string;
}

export interface OperationsSummary {
    server_now: string;

    individual: {
        total_unshipped_materials: number;
        running_materials: number;
        paused_materials: number;
        overdue_materials: number;
        unassigned_materials: number;
        ready_to_ship_boxes: number;

        stages: Array<{
            stage: string;
            count: number;
        }>;

        needs_review: number;
    };

    pov: {
        scope: "unfinished_projects";
        statuses: Array<{
            status: string;
            count: number;
        }>;
    };
}

export interface OperationsMaterial {
    id: string;
    tape_code: string | null;
    box_id: string;
    media_type: string;
    format: string;
    status: string;
    current_station: string | null;
    planned_start_at: string | null;
    due_at: string | null;
    box_closed: boolean;
    job: OperationsJob | null;

    assigned_operator: {
        id: string;
        name: string;
        status: string;
    } | null;

    active_work: Array<{
        id: string;
        stage: string;
        status: "running" | "paused";
        started_at: string | null;

        operator: {
            id: string;
            name: string;
        } | null;

        stage_matches_current: boolean;
    }>;
}

export interface OperationsShippingBox {
    id: string;
    closed_at: string | null;
    job: OperationsJob | null;
    total_materials: number;
    shipping_eligible: boolean;
}

export interface OperationsMaterialsResponse
    extends Page<OperationsMaterial> {
    server_now: string;
}

export type OperationsShippingResponse =
    Page<OperationsShippingBox>;

export interface OperationsMaterialQuery extends PageQuery {
    view: Exclude<OperationsView, "shipping">;
    stage?: string;
}