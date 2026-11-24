"use client";

import {
    useCallback,
    useEffect,
    useState
} from "react";

import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAdminResource } from "@/hooks/useAdminResource";
import { documentsService } from "@/services/documents.service";

const PAGE_SIZE = 10;

export function useDocuments() {
    const { search } = useDashboard();
    const query = useDebouncedValue(search.trim());

    const [section, setSection] = useState("");
    const [category, setCategory] = useState("");

    const filterKey = JSON.stringify([query, section, category]);

    const [pagination, setPagination] = useState({
        key: "",
        page: 1
    });

    const page =
        pagination.key === filterKey ? pagination.page : 1;

    const loader = useCallback(
        (signal: AbortSignal) =>
            documentsService.list(
                {
                    page,
                    limit: PAGE_SIZE,
                    search: query || undefined,
                    section: section || undefined,
                    category: category || undefined
                },
                signal
            ),
        [category, page, query, section]
    );

    const resource = useAdminResource(
        `documents:${filterKey}:${page}`,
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
    }, [filterKey, page, resource.data, totalPages]);

    return {
        ...resource,
        documents: resource.data?.data ?? [],
        total: resource.data?.meta.total ?? 0,
        totalPages,
        page,
        limit: PAGE_SIZE,
        section,
        category,
        setSection,
        setCategory,
        searching: search.trim() !== query,

        setPage(next: number) {
            setPagination({
                key: filterKey,
                page: Math.max(1, next)
            });
        }
    };
}