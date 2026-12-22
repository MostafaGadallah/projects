import { api } from "./axios";
import { AnalyticsSummary, ApiResponse } from "../types";

export const analyticsApi = {
  getSummary: async () => {
    const res = await api.get<ApiResponse<AnalyticsSummary>>("/analytics/summary");
    return res.data;
  },
};
