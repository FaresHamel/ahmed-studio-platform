import api from "@/apis/axios";

import type {
    CompanySettings,
    UpdateCompanySettingsInput
} from "@/types/settings";

export const settingsService = {
    async company(
        signal?: AbortSignal
    ): Promise<CompanySettings> {
        const { data } = await api.get<CompanySettings>(
            "/settings/company",
            { signal }
        );

        return data;
    },

    async updateCompany(
        input: UpdateCompanySettingsInput
    ): Promise<CompanySettings> {
        const { data } = await api.patch<CompanySettings>(
            "/settings/company",
            input
        );

        return data;
    }
};