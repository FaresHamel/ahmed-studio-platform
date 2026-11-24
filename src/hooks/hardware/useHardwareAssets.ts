"use client";

import { useCallback, useEffect, useState } from "react";

import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAdminResource } from "@/hooks/useAdminResource";
import { hardwareService } from "@/services/hardware.service";

import type { HardwareFilters } from "@/types/hardware";

const LIMIT = 10;

export function useHardwareAssets() {
    const { search } = useDashboard();

    const input = search.trim();
    const query = useDebouncedValue(input);

    const [status, setStatus] = useState("");
    const [deviceType, setDeviceType] = useState("");
    const [warranty, setWarranty] = useState<
        NonNullable<HardwareFilters["warranty"]> | ""
    >("");
    const [scope, setScope] = useState<
        NonNullable<HardwareFilters["scope"]>
    >("active");

    const filterKey = JSON.stringify([
        query,
        status,
        deviceType,
        scope,
        warranty
    ]);

    const [pagination, setPagination] = useState({
        key: "",
        page: 1
    });

    const page =
        pagination.key === filterKey
            ? pagination.page
            : 1;

    const loader = useCallback(
        (signal: AbortSignal) =>
            hardwareService.list(
                {
                    page,
                    limit: LIMIT,
                    search: query || undefined,
                    status: status || undefined,
                    device_type: deviceType || undefined,
                    scope,
                    warranty: warranty || undefined,
                },
                signal
            ),
        [page, query, status, deviceType, scope, warranty]
    );

    const resource = useAdminResource(
        `hardware-list:${filterKey}:${page}`,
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

        assets: resource.data?.data ?? [],
        total: resource.data?.meta.total ?? 0,
        totalPages,
        page,
        limit: LIMIT,

        searching: input !== query,

        status,
        setStatus,

        deviceType,
        setDeviceType,

        scope,
        setScope,
        warranty,
        setWarranty,
        setPage(next: number) {
            setPagination({
                key: filterKey,
                page: Math.max(
                    1,
                    Math.min(next, totalPages)
                )
            });
        }
    };
}