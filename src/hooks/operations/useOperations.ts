"use client";
import {
    useCallback,
    useEffect,
    useState
} from "react";

import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { useAdminResource } from "@/hooks/useAdminResource";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

import { operationsService } from "@/services/operations.service";

import type {
    OperationsMaterialsResponse,
    OperationsShippingResponse,
    OperationsView
} from "@/types/operations";

const LIMIT = 10;

type QueueResult =
    | {
        kind: "materials";
        response: OperationsMaterialsResponse;
    }
    | {
        kind: "shipping";
        response: OperationsShippingResponse;
    };

export function useOperations() {
    const { search } = useDashboard();

    const input = search.trim();
    const query = useDebouncedValue(input);

    const [view, setView] =
        useState<OperationsView>("running");

    const [stage, setStage] = useState("");

    const filterKey = JSON.stringify([
        view,
        query,
        view === "shipping" ? "" : stage
    ]);

    const [pagination, setPagination] = useState({
        key: "",
        page: 1
    });

    const page =
        pagination.key === filterKey
            ? pagination.page
            : 1;

    const summaryLoader = useCallback(
        (signal: AbortSignal) =>
            operationsService.summary(signal),
        []
    );

    const queueLoader = useCallback(
        async (signal: AbortSignal): Promise<QueueResult> => {
            const params = {
                page,
                limit: LIMIT,
                search: query || undefined
            };

            if (view === "shipping") {
                return {
                    kind: "shipping",
                    response: await operationsService.shipping(
                        params,
                        signal
                    )
                };
            }

            return {
                kind: "materials",
                response: await operationsService.materials(
                    {
                        ...params,
                        view,
                        stage: stage || undefined
                    },
                    signal
                )
            };
        },
        [page, query, view, stage]
    );

    const summaryResource = useAdminResource(
        "operations-summary",
        summaryLoader
    );

    const queueResource = useAdminResource(
        `operations-queue:${filterKey}:${page}`,
        queueLoader
    );

    const total =
        queueResource.data?.response.meta.total ?? 0;

    const totalPages = Math.max(
        1,
        queueResource.data?.response.meta.totalPages ?? 1
    );

    useEffect(() => {
        if (queueResource.data && page > totalPages) {
            setPagination({
                key: filterKey,
                page: totalPages
            });
        }
    }, [
        queueResource.data,
        page,
        totalPages,
        filterKey
    ]);

    const refreshSummary = summaryResource.refresh;
    const refreshQueue = queueResource.refresh;

    const refresh = useCallback(async () => {
        const results = await Promise.all([
            refreshSummary(),
            refreshQueue()
        ]);

        return results.every(Boolean);
    }, [refreshSummary, refreshQueue]);

    return {
        initialized: summaryResource.initialized,
        allowed: summaryResource.allowed,

        summary: summaryResource.data,
        summaryLoading: summaryResource.loading,
        summaryError: summaryResource.error,

        queue: queueResource.data,
        queueLoading: queueResource.loading,
        queueError: queueResource.error,

        refreshing:
            summaryResource.refreshing ||
            queueResource.refreshing,

        searching: input !== query,

        view,
        setView,

        stage,
        setStage,

        page,
        limit: LIMIT,
        total,
        totalPages,

        setPage(next: number) {
            setPagination({
                key: filterKey,
                page: Math.max(
                    1,
                    Math.min(next, totalPages)
                )
            });
        },

        refresh,
        refreshSummary,
        refreshQueue
    };
}