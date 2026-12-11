"use client";

import { useEffect, useState } from "react";

import {
  usePathname,
  useRouter,
  useSearchParams
} from "next/navigation";

import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { useAuthStore } from "@/store/auth.store";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

import { usersService } from "@/services/users.service";
import { accountError } from "@/lib/users/account-errors";

import type {
  PaginatedUsers,
  UserRoleFilter
} from "@/types/user";

const LIMIT = 10;

interface Outcome {
  key: string;
  requestKey: string;
  data: PaginatedUsers | null;
  error: string | null;
}

export function useAdminUsers() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actor = useAuthStore((state) => state.user);
  const initialized = useAuthStore(
    (state) => state.isInitialized
  );
  const sessionVersion = useAuthStore(
    (state) => state.sessionVersion
  );

  const { search } = useDashboard();

  const input = search.trim();
  const query = useDebouncedValue(input);

  // The URL is the source of truth for the selected role.
  const requestedRole = searchParams.get("role");

  const role: UserRoleFilter =
    requestedRole === "operator" ||
      requestedRole === "client"
      ? requestedRole
      : "all";

  const [revision, setRevision] = useState(0);

  const filterKey = JSON.stringify([
    actor?.id,
    sessionVersion,
    query,
    role
  ]);

  const [pagination, setPagination] = useState({
    filterKey: "",
    page: 1
  });

  const page =
    pagination.filterKey === filterKey
      ? pagination.page
      : 1;

  const key = JSON.stringify([filterKey, page]);
  const requestKey = JSON.stringify([key, revision]);

  const [outcome, setOutcome] =
    useState<Outcome | null>(null);

  const actorId = actor?.id;

  const canLoad =
    initialized &&
    Boolean(actorId) &&
    Boolean(actor?.roles.includes("admin"));

  useEffect(() => {
    if (!canLoad || !actorId) return;

    const controller = new AbortController();

    function isCurrentSession() {
      const auth = useAuthStore.getState();

      return (
        !controller.signal.aborted &&
        auth.user?.id === actorId &&
        auth.sessionVersion === sessionVersion &&
        Boolean(auth.user?.roles.includes("admin"))
      );
    }

    async function load() {
      try {
        const data = await usersService.list(
          {
            page,
            limit: LIMIT,
            search: query || undefined,
            role: role === "all" ? undefined : role
          },
          controller.signal
        );

        if (!isCurrentSession()) return;

        const lastPage = Math.max(
          1,
          data.meta.totalPages
        );

        if (page > lastPage) {
          setPagination({
            filterKey,
            page: lastPage
          });

          return;
        }

        setOutcome({
          key,
          requestKey,
          data,
          error: null
        });
      } catch (failure) {
        if (isCurrentSession()) {
          setOutcome({
            key,
            requestKey,
            data: null,
            error: accountError(
              failure,
              "Could not load accounts."
            )
          });
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [
    actorId,
    sessionVersion,
    canLoad,
    filterKey,
    key,
    page,
    query,
    requestKey,
    role
  ]);

  const current =
    canLoad && outcome?.key === key
      ? outcome
      : null;

  const error =
    current?.requestKey === requestKey
      ? current.error
      : null;

  const loading =
    canLoad &&
    (
      input !== query ||
      outcome?.requestKey !== requestKey
    );

  const data = current?.data;

  function setRole(next: UserRoleFilter) {
    if (next === role) return;

    const params = new URLSearchParams(
      searchParams.toString()
    );

    if (next === "all") {
      params.delete("role");
    } else {
      params.set("role", next);
    }

    params.delete("page");

    setPagination({
      filterKey: "",
      page: 1
    });

    const queryString = params.toString();

    router.push(
      queryString
        ? `${pathname}?${queryString}`
        : pathname,
      { scroll: false }
    );
  }

  function setPage(next: number) {
    const lastPage = Math.max(
      1,
      data?.meta.totalPages ?? 1
    );

    setPagination({
      filterKey,
      page: Math.max(1, Math.min(next, lastPage))
    });

    setRevision((value) => value + 1);
  }

  function refresh(resetPage = false) {
    if (resetPage) {
      setPagination({
        filterKey,
        page: 1
      });
    }

    setRevision((value) => value + 1);
  }

  return {
    users: data?.data ?? [],
    total: data?.meta.total ?? 0,
    totalPages: Math.max(
      1,
      data?.meta.totalPages ?? 1
    ),
    page,
    limit: LIMIT,
    loading,
    error,
    role,
    setRole,
    setPage,
    refresh,
    retry: () => refresh()
  };
}