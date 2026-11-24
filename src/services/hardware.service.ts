import api from "@/apis/axios";

import type {
    Page,
    PageQuery
} from "@/types/production-api";

import type {
    HardwareActivityResponse,
    HardwareAsset,
    HardwareComment,
    HardwareFilters,
    HardwareInput,
    HardwareOperationHours,
    HardwareQuickCheckInput,
    HardwareQuickCheckResponse
} from "@/types/hardware";

const path = (assetId: string) =>
    `/hardware/${encodeURIComponent(assetId)}`;

export const hardwareService = {
    async list(
        params: PageQuery & HardwareFilters = {},
        signal?: AbortSignal
    ): Promise<Page<HardwareAsset>> {
        const { data } = await api.get<Page<HardwareAsset>>(
            "/hardware",
            { params, signal }
        );

        return data;
    },

    async get(
        assetId: string,
        signal?: AbortSignal
    ): Promise<HardwareAsset> {
        const { data } = await api.get<HardwareAsset>(
            path(assetId),
            { signal }
        );

        return data;
    },

    async create(
        input: HardwareInput
    ): Promise<HardwareAsset> {
        const { data } = await api.post<HardwareAsset>(
            "/hardware",
            input
        );

        return data;
    },

    async update(
        assetId: string,
        input: Partial<HardwareInput>
    ): Promise<HardwareAsset> {
        const { data } = await api.patch<HardwareAsset>(
            path(assetId),
            input
        );

        return data;
    },

    async archive(
        assetId: string,
        reason: string
    ): Promise<HardwareAsset> {
        const { data } = await api.patch<HardwareAsset>(
            `${path(assetId)}/archive`,
            { reason: reason.trim() }
        );

        return data;
    },

    async restore(
        assetId: string,
        reason: string
    ): Promise<HardwareAsset> {
        const { data } = await api.patch<HardwareAsset>(
            `${path(assetId)}/restore`,
            { reason: reason.trim() }
        );

        return data;
    },

    async activity(
        assetId: string,
        signal?: AbortSignal
    ): Promise<HardwareActivityResponse> {
        const { data } = await api.get<HardwareActivityResponse>(
            `${path(assetId)}/activity`,
            { signal }
        );

        return data;
    },

    async addComment(
        assetId: string,
        text: string
    ): Promise<HardwareComment> {
        const { data } = await api.post<HardwareComment>(
            `${path(assetId)}/comments`,
            { text: text.trim() }
        );

        return data;
    },

    async quickCheck(
        assetId: string,
        input: HardwareQuickCheckInput
    ): Promise<HardwareQuickCheckResponse> {
        const { data } = await api.post<HardwareQuickCheckResponse>(
            `${path(assetId)}/quick-check`,
            input
        );

        return data;
    },

    async install(
        assetId: string,
        input: {
            location: string;
            reason: string;
        }
    ): Promise<HardwareAsset> {
        const { data } = await api.patch<HardwareAsset>(
            `${path(assetId)}/install`,
            {
                location: input.location.trim(),
                reason: input.reason.trim()
            }
        );

        return data;
    },

    async removeFromSystem(
        assetId: string,
        reason: string
    ): Promise<HardwareAsset> {
        const { data } = await api.patch<HardwareAsset>(
            `${path(assetId)}/remove-from-system`,
            { reason: reason.trim() }
        );

        return data;
    },

    async operationHours(
        assetId: string,
        signal?: AbortSignal
    ): Promise<HardwareOperationHours> {
        const { data } = await api.get<HardwareOperationHours>(
            `${path(assetId)}/operation-hours`,
            { signal }
        );

        return data;
    },
    async markForParts(
        assetId: string,
        reason: string
    ): Promise<HardwareAsset> {
        const { data } = await api.patch<HardwareAsset>(
            `${path(assetId)}/for-parts`,
            { reason: reason.trim() }
        );

        return data;
    },
};