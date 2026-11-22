import api from "@/apis/axios";
import type { Page, PageQuery, Message } from "@/types/production-api";
import type {
  CreateTaskAssignmentInput,
  UpdateTaskAssignmentInput,
  TaskAssignment,
  TaskItemInput,
  TaskActivityResponse
} from "@/types/tasks";

import type { TaskAssignmentComment } from "@/types/tasks";

const path = (id: string) => `/tasks/${encodeURIComponent(id)}`;
const itemPath = (id: string, itemId: string) =>
  `${path(id)}/items/${encodeURIComponent(itemId)}`;
export const tasksService = {
  async list(params: PageQuery = {}, signal?: AbortSignal) {
    return (await api.get<Page<TaskAssignment>>("/tasks", { params, signal }))
      .data;
  },
  async get(id: string, signal?: AbortSignal) {
    return (await api.get<TaskAssignment>(path(id), { signal })).data;
  },
  async activity(id: string, signal?: AbortSignal) {
    return (
      await api.get<TaskActivityResponse>(`${path(id)}/activity`, { signal })
    ).data;
  },
  async create(body: CreateTaskAssignmentInput) {
    return (await api.post<TaskAssignment>("/tasks", body)).data;
  },
  async update(id: string, body: UpdateTaskAssignmentInput) {
    return (await api.patch<TaskAssignment>(path(id), body)).data;
  },
  async start(id: string) {
    return (await api.patch<TaskAssignment>(`${path(id)}/start`)).data;
  },
  async remove(id: string) {
    return (await api.delete<Message>(path(id))).data;
  },
  async addItem(id: string, body: TaskItemInput) {
    return (await api.post<TaskAssignment>(`${path(id)}/items`, body)).data;
  },
  async updateItem(id: string, itemId: string, body: Partial<TaskItemInput>) {
    return (await api.patch<TaskAssignment>(itemPath(id, itemId), body)).data;
  },
  async completeItem(
    id: string,
    itemId: string,
    body: { done: boolean; proof_photo_url?: string | null }
  ) {
    return (
      await api.patch<TaskAssignment>(
        `${itemPath(id, itemId)}/completion`,
        body
      )
    ).data;
  },
  async removeItem(id: string, itemId: string) {
    return (await api.delete<TaskAssignment>(itemPath(id, itemId))).data;
  },
  async addComment(
    assignmentId: string,
    text: string
  ): Promise<TaskAssignmentComment> {
    const cleanedText = text.trim();

    if (!cleanedText || cleanedText.length > 4000) {
      throw new Error("Enter a comment of 1–4000 characters.");
    }

    const { data } = await api.post<TaskAssignmentComment>(
      `${path(assignmentId)}/comments`,
      { text: cleanedText }
    );

    return data;
  },
};
