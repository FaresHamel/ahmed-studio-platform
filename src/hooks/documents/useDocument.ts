"use client";

import { useCallback } from "react";

import {
    adminRequestError,
    useAdminResource
} from "@/hooks/useAdminResource";

import { documentsService } from "@/services/documents.service";

export function useDocument(documentId: string) {
    const loader = useCallback(
        async (signal: AbortSignal) => {
            const [documentResult, activityResult] =
                await Promise.allSettled([
                    documentsService.get(documentId, signal),
                    documentsService.activity(documentId, signal)
                ]);

            if (documentResult.status === "rejected") {
                throw documentResult.reason;
            }

            return {
                document: documentResult.value,

                activity:
                    activityResult.status === "fulfilled"
                        ? activityResult.value
                        : undefined,

                activityError:
                    activityResult.status === "rejected"
                        ? adminRequestError(
                            activityResult.reason,
                            "Could not load document activity."
                        )
                        : undefined
            };
        },
        [documentId]
    );

    return useAdminResource(
        `document:${documentId}`,
        loader
    );
}