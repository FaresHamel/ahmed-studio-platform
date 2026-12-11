"use client";

import { useEffect, useRef, useState } from "react";
import { customersService } from "@/services/customers.service";
import { useAuthStore } from "@/store/auth.store";
import { adminRequestError } from "@/hooks/useAdminResource";

import type {
    Customer,
    CustomerInput
} from "@/types/production-api";

export function useCreateCustomer(
    onCreated: (customer: Customer) => void
) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const lock = useRef(false);
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
        };
    }, []);

    async function create(input: CustomerInput): Promise<void> {
        const session = useAuthStore.getState();
        const accountId = session.user?.id;
        const version = session.sessionVersion;

        if (
            lock.current ||
            !session.isInitialized ||
            !session.user?.roles.includes("admin")
        ) {
            return;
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
        setBusy(true);
        setError(null);

        try {
            const customer = await customersService.create(input);

            if (isCurrent()) {
                onCreated(customer);
            }
        } catch (failure) {
            if (isCurrent()) {
                setError(
                    adminRequestError(failure, "Could not create customer.")
                );
            }
        } finally {
            lock.current = false;

            if (mounted.current) {
                setBusy(false);
            }
        }
    }

    return {
        create,
        busy,
        error,
        clearError: () => setError(null)
    };
}