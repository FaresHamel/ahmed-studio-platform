"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import axios from "axios";

import { accountService } from "@/services/account.service";
import { useAuthStore } from "@/store/auth.store";

import type {
    AccountProfile,
    UpdateAccountProfileInput
} from "@/types/account";

export function accountError(
    failure: unknown,
    fallback = "The request failed. Please try again."
): string {
    if (axios.isAxiosError<{ message?: string | string[] }>(failure)) {
        const message = failure.response?.data?.message;

        if (Array.isArray(message)) return message.join(" ");
        if (typeof message === "string") return message;
    }

    return fallback;
}

interface ProfileState {
    key: string;
    profile?: AccountProfile;
    error?: string;
    fetching: boolean;
}

export function useAccountProfile() {
    const accountId = useAuthStore((state) => state.user?.id);
    const initialized = useAuthStore((state) => state.isInitialized);
    const sessionVersion = useAuthStore((state) => state.sessionVersion);

    const allowed = initialized && Boolean(accountId);
    const key = JSON.stringify([accountId, sessionVersion]);

    const [state, setState] = useState<ProfileState | null>(null);

    const controllerRef = useRef<AbortController | null>(null);
    const requestRef = useRef(0);
    const mounted = useRef(false);
    const saveLock = useRef(false);

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
        };
    }, []);

    const refresh = useCallback(async (): Promise<boolean> => {
        if (!allowed) return false;

        controllerRef.current?.abort();

        const controller = new AbortController();
        const requestId = ++requestRef.current;

        controllerRef.current = controller;

        function isCurrent() {
            const auth = useAuthStore.getState();

            return (
                mounted.current &&
                !controller.signal.aborted &&
                requestRef.current === requestId &&
                auth.user?.id === accountId &&
                auth.sessionVersion === sessionVersion
            );
        }

        setState((previous) => ({
            key,
            profile: previous?.key === key ? previous.profile : undefined,
            fetching: true
        }));

        try {
            const profile = await accountService.profile(controller.signal);

            if (!isCurrent()) return false;

            setState({
                key,
                profile,
                fetching: false
            });

            return true;
        } catch (failure) {
            if (isCurrent()) {
                setState((previous) => ({
                    key,
                    profile: previous?.key === key ? previous.profile : undefined,
                    error: accountError(failure, "Could not load your profile."),
                    fetching: false
                }));
            }

            return false;
        }
    }, [accountId, allowed, key, sessionVersion]);

    useEffect(() => {
        if (!allowed) return;

        setSaveError(null);
        void refresh();

        return () => {
            controllerRef.current?.abort();
            requestRef.current++;
        };
    }, [allowed, refresh]);

    async function save(
        input: UpdateAccountProfileInput
    ): Promise<boolean> {
        const actor = useAuthStore.getState();

        if (
            saveLock.current ||
            !allowed ||
            actor.user?.id !== accountId ||
            actor.sessionVersion !== sessionVersion
        ) {
            return false;
        }

        saveLock.current = true;
        setSaving(true);
        setSaveError(null);

        // Prevent an older GET response from overwriting the saved profile.
        controllerRef.current?.abort();
        requestRef.current++;

        function isCurrentSession() {
            const auth = useAuthStore.getState();

            return (
                mounted.current &&
                auth.user?.id === accountId &&
                auth.sessionVersion === sessionVersion
            );
        }

        try {
            const profile = await accountService.updateProfile(input);

            if (!isCurrentSession()) return false;

            setState({
                key,
                profile,
                fetching: false
            });

            useAuthStore.setState((auth) => {
                if (
                    !auth.user ||
                    auth.user.id !== accountId ||
                    auth.sessionVersion !== sessionVersion
                ) {
                    return {};
                }

                return {
                    user: {
                        ...auth.user,
                        name: profile.name
                    }
                };
            });

            return true;
        } catch (failure) {
            if (isCurrentSession()) {
                setSaveError(
                    accountError(failure, "Could not save your profile.")
                );
            }

            return false;
        } finally {
            saveLock.current = false;

            if (mounted.current) {
                setSaving(false);
            }
        }
    }

    const current = allowed && state?.key === key ? state : null;

    return {
        initialized,
        allowed,
        profile: current?.profile,
        error: current?.error,
        loading: allowed && !current?.profile && !current?.error,
        refreshing: Boolean(current?.fetching),
        saving,
        saveError,
        refresh,
        save
    };
}