"use client";

import { useEffect, useRef, useState } from "react";

import { accountSecurityService } from "@/services/account-security.service";
import { accountError } from "./useAccountProfile";
import { useAuthStore } from "@/store/auth.store";

import type {
    EmailChangeRequest,
    RequestEmailChangeInput
} from "@/types/auth";

export function useChangeEmail() {
    const accountId = useAuthStore((state) => state.user?.id);
    const sessionVersion = useAuthStore(
        (state) => state.sessionVersion
    );

    const key = JSON.stringify([accountId, sessionVersion]);

    const [busy, setBusy] = useState(false);

    const [pendingState, setPendingState] = useState<{
        key: string;
        request: EmailChangeRequest;
    } | null>(null);

    const [failure, setFailure] = useState<{
        key: string;
        message: string;
    } | null>(null);

    const mounted = useRef(false);
    const lock = useRef(false);

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
        };
    }, []);

    const pending =
        pendingState?.key === key
            ? pendingState.request
            : null;

    function isCurrent(id: string, version: number) {
        const current = useAuthStore.getState();

        return (
            mounted.current &&
            current.user?.id === id &&
            current.sessionVersion === version
        );
    }

    async function requestCode(
        input: RequestEmailChangeInput
    ): Promise<boolean> {
        if (lock.current) return false;

        setFailure(null);

        const initial = useAuthStore.getState();

        if (
            !initial.user ||
            initial.user.id !== accountId ||
            initial.sessionVersion !== sessionVersion
        ) {
            return false;
        }

        const newEmail = input.newEmail.trim().toLowerCase();

        if (newEmail === initial.user.email.toLowerCase()) {
            setFailure({
                key,
                message: "Enter an email different from your current email."
            });

            return false;
        }

        lock.current = true;
        setBusy(true);

        try {
            const request =
                await accountSecurityService.requestEmailChange({
                    newEmail,
                    currentPassword: input.currentPassword
                });

            if (
                !isCurrent(initial.user.id, initial.sessionVersion)
            ) {
                return false;
            }

            setPendingState({ key, request });

            return true;
        } catch (error) {
            if (isCurrent(initial.user.id, initial.sessionVersion)) {
                setFailure({
                    key,
                    message: accountError(
                        error,
                        "Could not request a verification code."
                    )
                });
            }

            return false;
        } finally {
            lock.current = false;

            if (mounted.current) setBusy(false);
        }
    }

    async function confirmCode(code: string): Promise<boolean> {
        if (lock.current || !pending) return false;

        setFailure(null);

        if (!/^\d{6}$/.test(code)) {
            setFailure({
                key,
                message: "Enter the six-digit verification code."
            });

            return false;
        }

        const initial = useAuthStore.getState();

        if (
            !initial.user ||
            initial.user.id !== accountId ||
            initial.sessionVersion !== sessionVersion
        ) {
            return false;
        }

        lock.current = true;
        setBusy(true);

        try {
            await accountSecurityService.confirmEmailChange({
                requestId: pending.requestId,
                code
            });

            const current = useAuthStore.getState();

            const success =
                mounted.current &&
                current.user?.id === initial.user.id &&
                current.sessionVersion === initial.sessionVersion + 1;

            if (success) {
                setPendingState(null);
            }

            return success;
        } catch (error) {
            if (isCurrent(initial.user.id, initial.sessionVersion)) {
                setFailure({
                    key,
                    message: accountError(
                        error,
                        "Could not confirm the change. Check your account before retrying."
                    )
                });
            }

            return false;
        } finally {
            lock.current = false;

            if (mounted.current) setBusy(false);
        }
    }

    function startAgain() {
        if (lock.current) return;

        setPendingState(null);
        setFailure(null);
    }

    return {
        busy,
        pending,
        error: failure?.key === key ? failure.message : null,
        clearError: () => setFailure(null),
        requestCode,
        confirmCode,
        startAgain
    };
}