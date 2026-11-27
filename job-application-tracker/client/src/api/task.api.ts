import { api } from "./axios";
import { Task, ApiResponse, PaginatedResponse } from "../types";

export const taskApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<Task>>("/tasks", { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<Task>>(`/tasks/${id}`);
    return res.data;
  },

  create: async (data: any) => {
    const res = await api.post<ApiResponse<Task>>("/tasks", data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put<ApiResponse<Task>>(`/tasks/${id}`, data);
    return res.data;
  },

  complete: async (id: string) => {
    const res = await api.patch<ApiResponse<Task>>(`/tasks/${id}/complete`);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/tasks/${id}`);
    return res.data;
  },
};
