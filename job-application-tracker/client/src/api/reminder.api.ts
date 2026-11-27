import { api } from "./axios";
import { Reminder, ApiResponse, PaginatedResponse } from "../types";

export const reminderApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<Reminder>>("/reminders", { params });
    return res.data;
  },

  create: async (data: any) => {
    const res = await api.post<ApiResponse<Reminder>>("/reminders", data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put<ApiResponse<Reminder>>(`/reminders/${id}`, data);
    return res.data;
  },

  dismiss: async (id: string) => {
    const res = await api.patch<ApiResponse<Reminder>>(`/reminders/${id}/dismiss`);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/reminders/${id}`);
    return res.data;
  },
};
