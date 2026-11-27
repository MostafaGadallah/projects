import { api } from "./axios";
import { ActivityLog, PaginatedResponse } from "../types";

export const activityApi = {
  getAll: async (params?: Record<string, any>) => {
    const res = await api.get<PaginatedResponse<ActivityLog>>("/activity", { params });
    return res.data;
  },
};
