import { api } from './api';
import { ApiResponse, ApiRequestLog, UsageSummary } from '../types';

export interface LogFilterParams {
  projectId: string;
  from?: string;
  to?: string;
  status?: number;
  method?: string;
  apiKeyId?: string;
  page?: number;
  limit?: number;
}

export const usageApi = {
  async getProjectLogs(params: LogFilterParams) {
    const res = await api.get<ApiResponse<{ logs: ApiRequestLog[] }>>(`/api/projects/${params.projectId}/logs`, {
      params: {
        from: params.from,
        to: params.to,
        status: params.status,
        method: params.method,
        apiKeyId: params.apiKeyId,
        page: params.page || 1,
        limit: params.limit || 50,
      },
    });
    return res.data;
  },

  async getProjectUsage(projectId: string, from?: string, to?: string) {
    const res = await api.get<ApiResponse<UsageSummary>>(`/api/projects/${projectId}/usage`, {
      params: { from, to },
    });
    return res.data;
  },
};
