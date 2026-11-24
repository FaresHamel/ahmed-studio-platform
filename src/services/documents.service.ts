import api from "@/apis/axios";

import type {
    Message,
    Page,
    PageQuery
} from "@/types/production-api";

import type {
    DocumentActivityResponse,
    DocumentInput,
    StudioDocument
} from "@/types/documents";

const documentPath = (id: string) =>
    `/documents/${encodeURIComponent(id)}`;

export const documentsService = {
    async list(
        params: PageQuery & {
            section?: string;
            category?: string;
        } = {},
        signal?: AbortSignal
    ): Promise<Page<StudioDocument>> {
        const { data } = await api.get<Page<StudioDocument>>(
            "/documents",
            { params, signal }
        );

        return data;
    },

    async get(
        id: string,
        signal?: AbortSignal
    ): Promise<StudioDocument> {
        const { data } = await api.get<StudioDocument>(
            documentPath(id),
            { signal }
        );

        return data;
    },

    async create(body: DocumentInput): Promise<StudioDocument> {
        const { data } = await api.post<StudioDocument>(
            "/documents",
            body
        );

        return data;
    },

    async update(
        id: string,
        body: Partial<DocumentInput>
    ): Promise<StudioDocument> {
        const { data } = await api.patch<StudioDocument>(
            documentPath(id),
            body
        );

        return data;
    },

    async remove(id: string): Promise<Message> {
        const { data } = await api.delete<Message>(
            documentPath(id)
        );

        return data;
    },

    async activity(
        id: string,
        signal?: AbortSignal
    ): Promise<DocumentActivityResponse> {
        const { data } = await api.get<DocumentActivityResponse>(
            `${documentPath(id)}/activity`,
            { signal }
        );

        return data;
    }
};