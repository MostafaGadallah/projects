import { api } from "./axios";
import { Note, ApiResponse, PaginatedResponse } from "../types";

export const noteApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<Note>>("/notes", { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<Note>>(`/notes/${id}`);
    return res.data;
  },

  create: async (data: any) => {
    const res = await api.post<ApiResponse<Note>>("/notes", data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put<ApiResponse<Note>>(`/notes/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/notes/${id}`);
    return res.data;
  },
};
