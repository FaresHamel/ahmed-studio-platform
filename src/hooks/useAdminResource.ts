"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import axios from "axios";
import { useAuthStore } from "@/store/auth.store";

export function adminRequestError(
    failure: unknown,
    fallback = "The request failed. Please try again."
): string {
    if (axios.isAxiosError<{ message?: string | string[] }>(failure)) {
        const message = failure.response?.data?.message;

        if (Array.isArray(message)) return message.join(" ");
        if (typeof message === "string") return message;
    }

    if (failure instanceof Error && !axios.isAxiosError(failure)) {
        return failure.message;
    }

    return fallback;
}

interface ResourceState<T> {
    key: string;
    data?: T;
    error?: string;
    fetching: boolean;
}

export function useAdminResource<T>(
    resourceKey: string,
    loader: (signal: AbortSignal) => Promise<T>
) {
    const accountId = useAuthStore((state) => state.user?.id);
    const initialized = useAuthStore((state) => state.isInitialized);

    const isAdmin = useAuthStore((state) =>
        Boolean(state.user?.roles.includes("admin"))
    );

    const allowed = initialized && isAdmin;
    const key = JSON.stringify([resourceKey, accountId]);

    const [state, setState] =
        useState<ResourceState<T> | null>(null);

    const controllerRef = useRef<AbortController | null>(null);
    const requestRef = useRef(0);

    const refresh = useCallback(async (): Promise<boolean> => {
        if (!allowed) return false;

        controllerRef.current?.abort();

        const controller = new AbortController();
        const requestId = ++requestRef.current;

        controllerRef.current = controller;

        function isCurrentRequest() {
            const auth = useAuthStore.getState();

            return (
                !controller.signal.aborted &&
                requestRef.current === requestId &&
                auth.isInitialized &&
                auth.user?.id === accountId &&
                Boolean(auth.user?.roles.includes("admin"))
            );
        }

        setState((previous) => ({
            key,
            data: previous?.key === key ? previous.data : undefined,
            fetching: true
        }));

        try {
            const data = await loader(controller.signal);

            if (!isCurrentRequest()) return false;

            setState({
                key,
                data,
                fetching: false
            });

            return true;
        } catch (failure) {
            if (isCurrentRequest()) {
                setState((previous) => ({
                    key,
                    data: previous?.key === key ? previous.data : undefined,
                    fetching: false,
                    error: adminRequestError(failure)
                }));
            }

            return false;
        }
    }, [accountId, allowed, key, loader]);

    useEffect(() => {
        if (!allowed) return;

        void refresh();

        return () => {
            controllerRef.current?.abort();
            requestRef.current++;
        };
    }, [allowed, refresh]);

    const current =
        allowed && state?.key === key ? state : null;

    return {
        accountId,
        initialized,
        allowed,
        data: current?.data,
        error: current?.error,
        loading:
            allowed &&
            (!current || (current.fetching && !current.data)),
        refreshing: Boolean(current?.fetching),
        refresh
    };
}