import api from "@/apis/axios";

import type {
    RecentQuery,
    RecentResponse
} from "@/types/recent";

export const recentService = {
    async list(
        params: RecentQuery,
        signal?: AbortSignal
    ): Promise<RecentResponse> {
        const { data } = await api.get<RecentResponse>(
            "/recent",
            { params, signal }
        );

        return data;
    }
};