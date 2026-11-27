import { api } from "./axios";
import { JobApplication, ApplicationStatus, ApiResponse, PaginatedResponse } from "../types";

export const applicationApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<JobApplication>>("/applications", { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<JobApplication>>(`/applications/${id}`);
    return res.data;
  },

  create: async (data: any) => {
    const res = await api.post<ApiResponse<JobApplication>>("/applications", data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put<ApiResponse<JobApplication>>(`/applications/${id}`, data);
    return res.data;
  },

  changeStatus: async (id: string, status: ApplicationStatus) => {
    const res = await api.patch<ApiResponse<JobApplication>>(`/applications/${id}/status`, { status });
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/applications/${id}`);
    return res.data;
  },
};
