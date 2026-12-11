"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { individualService } from "@/services/individual.service";
import { useAdminResource, adminRequestError } from "@/hooks/useAdminResource";
import { useAuthStore } from "@/store/auth.store";

import type { DeliveryMethod } from "@/types/production-api";

export function useDeliveryMethods() {
    const loader = useCallback(
        (signal: AbortSignal) =>
            individualService.deliveryMethods(signal),
        []
    );

    const resource = useAdminResource(
        "individual-delivery-methods",
        loader
    );

    const [created, setCreated] = useState<{
        accountId: string;
        version: number;
        method: DeliveryMethod;
    } | null>(null);

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const lock = useRef(false);
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    async function create(name: string): Promise<DeliveryMethod | null> {
        const auth = useAuthStore.getState();

        if (
            lock.current ||
            !auth.isInitialized ||
            !auth.user?.roles.includes("admin")
        ) {
            return null;
        }

        const accountId = auth.user.id;
        const version = auth.sessionVersion;
        const cleanName = name.trim().replace(/\s+/g, " ");

        if (cleanName.length < 2 || cleanName.length > 80) {
            setSaveError("Enter a name between 2 and 80 characters.");
            return null;
        }

        function isCurrent() {
            const current = useAuthStore.getState();

            return (
                mounted.current &&
                current.user?.id === accountId &&
                current.sessionVersion === version &&
                Boolean(current.user?.roles.includes("admin"))
            );
        }

        lock.current = true;
        setSaving(true);
        setSaveError(null);

        try {
            const method =
                await individualService.createDeliveryMethod(cleanName);

            if (!isCurrent()) return null;

            // Keep the created option available even if refreshing fails.
            setCreated({ accountId, version, method });
            void resource.refresh();

            return method;
        } catch (failure) {
            if (isCurrent()) {
                setSaveError(
                    adminRequestError(failure, "Could not create delivery method.")
                );
            }

            return null;
        } finally {
            lock.current = false;

            if (mounted.current) {
                setSaving(false);
            }
        }
    }

    const auth = useAuthStore();
    const methods = [...(resource.data ?? [])];

    if (
        resource.allowed &&
        created?.accountId === auth.user?.id &&
        created?.version === auth.sessionVersion &&
        !methods.some((method) => method.id === created.method.id)
    ) {
        methods.push(created.method);
    }

    methods.sort((a, b) => a.name.localeCompare(b.name));

    return {
        methods,
        loading: resource.loading,
        error: resource.error,
        refresh: resource.refresh,
        saving,
        saveError,
        clearError: () => setSaveError(null),
        create
    };
}