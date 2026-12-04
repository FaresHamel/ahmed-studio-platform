export interface CompanySettings {
    configured: boolean;
    studio_name: string;
    address: string | null;
    contact_email: string | null;
    phone: string | null;
    website: string | null;
    updated_by: string | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface UpdateCompanySettingsInput {
    studio_name: string;
    address: string;
    contact_email: string;
    phone: string;
    website: string;
}