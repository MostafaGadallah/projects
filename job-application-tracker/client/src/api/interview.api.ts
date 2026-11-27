import { api } from "./axios";
import { Interview, ApiResponse, PaginatedResponse } from "../types";

export const interviewApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<Interview>>("/interviews", { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<Interview>>(`/interviews/${id}`);
    return res.data;
  },

  create: async (data: any) => {
    const res = await api.post<ApiResponse<Interview>>("/interviews", data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put<ApiResponse<Interview>>(`/interviews/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/interviews/${id}`);
    return res.data;
  },
};
