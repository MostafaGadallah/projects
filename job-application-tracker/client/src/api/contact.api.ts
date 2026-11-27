import { api } from "./axios";
import { Contact, ApiResponse, PaginatedResponse } from "../types";

export const contactApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<Contact>>("/contacts", { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<Contact>>(`/contacts/${id}`);
    return res.data;
  },

  create: async (data: any) => {
    const res = await api.post<ApiResponse<Contact>>("/contacts", data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put<ApiResponse<Contact>>(`/contacts/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/contacts/${id}`);
    return res.data;
  },
};
