"use client";

import { useEffect, useRef, useState } from "react";

import { accountSecurityService } from "@/services/account-security.service";
import { accountError } from "./useAccountProfile";
import { useAuthStore } from "@/store/auth.store";

import type { ChangePasswordInput } from "@/types/auth";

export function useChangePassword() {
    const accountId = useAuthStore((state) => state.user?.id);
    const sessionVersion = useAuthStore(
        (state) => state.sessionVersion
    );

    const [busy, setBusy] = useState(false);

    const [failure, setFailure] = useState<{
        key: string;
        message: string;
    } | null>(null);

    const mounted = useRef(false);
    const lock = useRef(false);

    const key = JSON.stringify([accountId, sessionVersion]);

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
        };
    }, []);

    function showError(message: string) {
        setFailure({ key, message });
    }

    async function submit(
        input: ChangePasswordInput
    ): Promise<boolean> {
        if (lock.current) return false;

        setFailure(null);

        if (input.newPassword.length < 8) {
            showError("Use at least 8 characters.");
            return false;
        }

        if (
            new TextEncoder().encode(input.newPassword).length > 72
        ) {
            showError("The new password is too long.");
            return false;
        }

        if (input.newPassword !== input.confirmPassword) {
            showError("New passwords do not match.");
            return false;
        }

        if (input.newPassword === input.currentPassword) {
            showError("Choose a different password.");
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
            await accountSecurityService.changePassword(input);

            const current = useAuthStore.getState();

            return (
                mounted.current &&
                current.user?.id === initial.user.id &&
                current.sessionVersion === initial.sessionVersion + 1
            );
        } catch (error) {
            const current = useAuthStore.getState();

            if (
                mounted.current &&
                current.user?.id === initial.user.id &&
                current.sessionVersion === initial.sessionVersion
            ) {
                setFailure({
                    key,
                    message: accountError(
                        error,
                        "Could not complete the password change. Check your account before retrying."
                    )
                });
            }

            return false;
        } finally {
            lock.current = false;

            if (mounted.current) {
                setBusy(false);
            }
        }
    }

    return {
        busy,
        error: failure?.key === key ? failure.message : null,
        clearError: () => setFailure(null),
        submit
    };
}