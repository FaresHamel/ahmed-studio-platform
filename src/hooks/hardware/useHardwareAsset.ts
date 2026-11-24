"use client";

import { useCallback } from "react";

import {
    adminRequestError,
    useAdminResource
} from "@/hooks/useAdminResource";

import { hardwareService } from "@/services/hardware.service";

export function useHardwareAsset(assetId: string) {
    const loader = useCallback(
        async (signal: AbortSignal) => {
            const [
                assetResult,
                activityResult,
                hoursResult
            ] = await Promise.allSettled([
                hardwareService.get(assetId, signal),
                hardwareService.activity(assetId, signal),
                hardwareService.operationHours(assetId, signal)
            ]);

            if (assetResult.status === "rejected") {
                throw assetResult.reason;
            }

            return {
                asset: assetResult.value,

                activity:
                    activityResult.status === "fulfilled"
                        ? activityResult.value
                        : undefined,

                activityError:
                    activityResult.status === "rejected"
                        ? adminRequestError(
                            activityResult.reason,
                            "Could not load equipment activity."
                        )
                        : undefined,

                hours:
                    hoursResult.status === "fulfilled"
                        ? hoursResult.value
                        : undefined,

                hoursError:
                    hoursResult.status === "rejected"
                        ? adminRequestError(
                            hoursResult.reason,
                            "Could not load operation hours."
                        )
                        : undefined
            };
        },
        [assetId]
    );

    const resource = useAdminResource(
        `hardware-details:${assetId}`,
        loader
    );

    return {
        ...resource,

        asset: resource.data?.asset,
        activity: resource.data?.activity,
        activityError: resource.data?.activityError,
        hours: resource.data?.hours,
        hoursError: resource.data?.hoursError
    };
}