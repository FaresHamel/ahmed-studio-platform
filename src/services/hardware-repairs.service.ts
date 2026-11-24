import api from "@/apis/axios";

import type {
    CompleteHardwareTestInput,
    CompleteHardwareTestResponse,
    HardwareRepairDetails,
    HardwareRepairResponse,
    HardwareRepairTicket,
    HardwareSiteTest,
    RecordHardwareRepairInput,
    ScheduleHardwareTestInput
} from "@/types/hardware-repairs";

const root = (assetId: string) =>
    `/hardware/${encodeURIComponent(assetId)}/repairs`;

const ticketPath = (assetId: string, ticketId: string) =>
    `${root(assetId)}/${encodeURIComponent(ticketId)}`;

export const hardwareRepairsService = {
    async list(
        assetId: string,
        signal?: AbortSignal
    ): Promise<HardwareRepairTicket[]> {
        return (
            await api.get<HardwareRepairTicket[]>(
                root(assetId),
                { signal }
            )
        ).data;
    },

    async get(
        assetId: string,
        ticketId: string,
        signal?: AbortSignal
    ): Promise<HardwareRepairDetails> {
        return (
            await api.get<HardwareRepairDetails>(
                ticketPath(assetId, ticketId),
                { signal }
            )
        ).data;
    },

    async report(
        assetId: string,
        complaint: string
    ): Promise<HardwareRepairResponse> {
        return (
            await api.post<HardwareRepairResponse>(
                root(assetId),
                { complaint: complaint.trim() }
            )
        ).data;
    },

    async start(
        assetId: string,
        ticketId: string,
        reason: string
    ): Promise<HardwareRepairTicket> {
        return (
            await api.patch<HardwareRepairTicket>(
                `${ticketPath(assetId, ticketId)}/start`,
                { reason: reason.trim() }
            )
        ).data;
    },

    async record(
        assetId: string,
        ticketId: string,
        input: RecordHardwareRepairInput
    ): Promise<HardwareRepairResponse> {
        return (
            await api.patch<HardwareRepairResponse>(
                `${ticketPath(assetId, ticketId)}/repair`,
                input
            )
        ).data;
    },

    async schedule(
        assetId: string,
        ticketId: string,
        input: ScheduleHardwareTestInput
    ): Promise<HardwareSiteTest> {
        return (
            await api.post<HardwareSiteTest>(
                `${ticketPath(assetId, ticketId)}/tests`,
                input
            )
        ).data;
    },

    async startTest(
        assetId: string,
        ticketId: string,
        checkId: string
    ): Promise<HardwareSiteTest> {
        return (
            await api.patch<HardwareSiteTest>(
                `${ticketPath(assetId, ticketId)}/tests/${encodeURIComponent(checkId)}/start`
            )
        ).data;
    },

    async completeTest(
        assetId: string,
        ticketId: string,
        checkId: string,
        input: CompleteHardwareTestInput
    ): Promise<CompleteHardwareTestResponse> {
        return (
            await api.patch<CompleteHardwareTestResponse>(
                `${ticketPath(assetId, ticketId)}/tests/${encodeURIComponent(checkId)}/complete`,
                input
            )
        ).data;
    }
};