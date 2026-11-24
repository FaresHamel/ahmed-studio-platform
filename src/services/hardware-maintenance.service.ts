import api from "@/apis/axios";

import type { HardwareAsset } from "@/types/hardware";

import type {
  HardwareMaintenanceCompleteInput,
  HardwareMaintenanceCompleteResponse,
  HardwareMaintenanceConfiguration,
  HardwareMaintenanceHistory,
  HardwareMaintenanceStatus,
  HardwareMaintenanceTemplateInput,
  HardwareRoutine
} from "@/types/hardware-maintenance";

const root = (assetId: string) =>
  `/hardware/${encodeURIComponent(assetId)}/maintenance`;

export const hardwareMaintenanceService = {
  async status(
    assetId: string,
    signal?: AbortSignal
  ): Promise<HardwareMaintenanceStatus> {
    return (
      await api.get<HardwareMaintenanceStatus>(
        root(assetId),
        { signal }
      )
    ).data;
  },

  async history(
    assetId: string,
    signal?: AbortSignal
  ): Promise<HardwareMaintenanceHistory> {
    return (
      await api.get<HardwareMaintenanceHistory>(
        `${root(assetId)}/history`,
        { signal }
      )
    ).data;
  },

  async configure(
    assetId: string,
    input: HardwareMaintenanceConfiguration
  ): Promise<HardwareAsset> {
    return (
      await api.patch<HardwareAsset>(
        `${root(assetId)}/configuration`,
        input
      )
    ).data;
  },

  async saveTemplate(
    input: HardwareMaintenanceTemplateInput
  ): Promise<unknown> {
    return (
      await api.post(
        "/hardware/maintenance/templates",
        input
      )
    ).data;
  },

  async complete(
    assetId: string,
    routine: HardwareRoutine,
    input: HardwareMaintenanceCompleteInput
  ): Promise<HardwareMaintenanceCompleteResponse> {
    return (
      await api.post<HardwareMaintenanceCompleteResponse>(
        `${root(assetId)}/${routine}/complete`,
        input
      )
    ).data;
  },

  async snooze(
    assetId: string,
    routine: HardwareRoutine,
    input: {
      snoozed_until: string;
      reason: string;
    }
  ): Promise<unknown> {
    return (
      await api.patch(
        `${root(assetId)}/${routine}/snooze`,
        input
      )
    ).data;
  }
};