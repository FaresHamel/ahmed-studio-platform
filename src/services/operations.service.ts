import api from "@/apis/axios";

import type { PageQuery } from "@/types/production-api";

import type {
    OperationsMaterialQuery,
    OperationsMaterialsResponse,
    OperationsShippingResponse,
    OperationsSummary
} from "@/types/operations";

export const operationsService = {
    async summary(
        signal?: AbortSignal
    ): Promise<OperationsSummary> {
        const { data } = await api.get<OperationsSummary>(
            "/operations/summary",
            { signal }
        );

        return data;
    },

    async materials(
        params: OperationsMaterialQuery,
        signal?: AbortSignal
    ): Promise<OperationsMaterialsResponse> {
        const { data } =
            await api.get<OperationsMaterialsResponse>(
                "/operations/materials",
                { params, signal }
            );

        return data;
    },

    async shipping(
        params: PageQuery,
        signal?: AbortSignal
    ): Promise<OperationsShippingResponse> {
        const { data } =
            await api.get<OperationsShippingResponse>(
                "/operations/shipping",
                { params, signal }
            );

        return data;
    }
};