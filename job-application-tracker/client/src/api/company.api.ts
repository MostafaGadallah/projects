import { api } from "./axios";
import { Company, ApiResponse, PaginatedResponse } from "../types";

export const companyApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<Company>>("/companies", { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<Company>>(`/companies/${id}`);
    return res.data;
  },

  create: async (data: Partial<Company>) => {
    const res = await api.post<ApiResponse<Company>>("/companies", data);
    return res.data;
  },

  update: async (id: string, data: Partial<Company>) => {
    const res = await api.put<ApiResponse<Company>>(`/companies/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/companies/${id}`);
    return res.data;
  },
};
