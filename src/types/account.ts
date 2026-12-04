import type { UserRole } from "@/types/auth";

export interface AccountProfile {
    id: string;
    email: string;
    name: string | null;
    phone: string | null;
    roles: UserRole[];
    status: "active" | "inactive";
    operator_type: string | null;
    account_created_at: string;
    account_updated_at: string;
    profile_created_at: string | null;
    profile_updated_at: string | null;
}

export interface UpdateAccountProfileInput {
    name?: string;
    phone?: string;
}