import api from "@/apis/axios";

import type {
    AccountProfile,
    UpdateAccountProfileInput
} from "@/types/account";

export const accountService = {
    async profile(signal?: AbortSignal): Promise<AccountProfile> {
        const { data } = await api.get<AccountProfile>(
            "/account/profile",
            { signal }
        );

        return data;
    },

    async updateProfile(
        input: UpdateAccountProfileInput
    ): Promise<AccountProfile> {
        const { data } = await api.patch<AccountProfile>(
            "/account/profile",
            input
        );

        return data;
    }
};