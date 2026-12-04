"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import {
    adminRequestError,
    useAdminResource
} from "@/hooks/useAdminResource";

import { settingsService } from "@/services/settings.service";
import { useAuthStore } from "@/store/auth.store";

import type { UpdateCompanySettingsInput } from "@/types/settings";

export function useCompanySettings() {
    const loader = useCallback(
        (signal: AbortSignal) =>
            settingsService.company(signal),
        []
    );

    const resource = useAdminResource(
        "company-settings",
        loader
    );

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const mounted = useRef(false);
    const lock = useRef(false);

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
        };
    }, []);

    async function save(
        input: UpdateCompanySettingsInput
    ): Promise<"saved" | "saved-refresh-failed" | false> {
        if (lock.current) return false;

        const actor = useAuthStore.getState();
        const actorId = actor.user?.id;
        const version = actor.sessionVersion;

        if (!actorId || !actor.user?.roles.includes("admin")) {
            return false;
        }

        function isCurrent() {
            const current = useAuthStore.getState();

            return (
                mounted.current &&
                current.user?.id === actorId &&
                current.sessionVersion === version &&
                Boolean(current.user?.roles.includes("admin"))
            );
        }

        lock.current = true;
        setSaving(true);
        setSaveError(null);

        try {
            try {
                await settingsService.updateCompany(input);
            } catch (failure) {
                if (isCurrent()) {
                    setSaveError(
                        adminRequestError(
                            failure,
                            "Could not save company information."
                        )
                    );
                }

                return false;
            }

            if (!isCurrent()) return false;

            const refreshed = await resource.refresh();

            if (!isCurrent()) return false;

            return refreshed ? "saved" : "saved-refresh-failed";
        } finally {
            lock.current = false;

            if (mounted.current) {
                setSaving(false);
            }
        }
    }

    return {
        ...resource,
        settings: resource.data,
        saving,
        saveError,
        save
    };
}