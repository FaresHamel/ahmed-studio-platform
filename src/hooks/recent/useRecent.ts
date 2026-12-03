"use client";

import { useCallback, useEffect, useState } from "react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAdminResource } from "@/hooks/useAdminResource";
import { recentService } from "@/services/recent.service";

import type { RecentModule } from "@/types/recent";

const LIMIT = 10;

export function useRecent() {
    const { search } = useDashboard();
    const input = search.trim();
    const query = useDebouncedValue(input);

    const [module, setModule] = useState<RecentModule | "">("");
    const [action, setAction] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");

    const filterKey = JSON.stringify([
        query,
        module,
        action,
        from,
        to
    ]);

    const [pagination, setPagination] = useState({
        key: "",
        page: 1
    });

    const page =
        pagination.key === filterKey ? pagination.page : 1;

    const loader = useCallback(
        (signal: AbortSignal) =>
            recentService.list(
                {
                    page,
                    limit: LIMIT,
                    search: query || undefined,
                    module: module || undefined,
                    action: action || undefined,
                    from: from || undefined,
                    to: to || undefined
                },
                signal
            ),
        [page, query, module, action, from, to]
    );

    const resource = useAdminResource(
        `recent:${filterKey}:${page}`,
        loader
    );

    const totalPages = Math.max(
        1,
        resource.data?.meta.totalPages ?? 1
    );

    useEffect(() => {
        if (resource.data && page > totalPages) {
            setPagination({
                key: filterKey,
                page: totalPages
            });
        }
    }, [resource.data, page, totalPages, filterKey]);

    return {
        ...resource,
        events: resource.data?.data ?? [],
        filters: resource.data?.filters,
        total: resource.data?.meta.total ?? 0,
        totalPages,
        page,
        limit: LIMIT,
        searching: input !== query,

        module,
        action,
        from,
        to,

        setModule(value: RecentModule | "") {
            setModule(value);
            setAction("");
        },

        setAction,
        setFrom,
        setTo,

        clearFilters() {
            setModule("");
            setAction("");
            setFrom("");
            setTo("");
        },

        setPage(value: number) {
            setPagination({
                key: filterKey,
                page: Math.max(1, Math.min(value, totalPages))
            });
        }
    };
}