import { apiClient } from './api';
import type {
  GlobalOverview,
  EndpointStatsResponse,
  MonitoringCheck,
  PaginatedResult,
  AlertEvent,
  ApiResponse,
} from '../types';

export const analyticsApi = {
  async getGlobalOverview(): Promise<GlobalOverview> {
    const res = await apiClient.get<ApiResponse<GlobalOverview>>('/analytics/overview');
    return res.data.data!;
  },

  async getEndpointStats(id: string, range: string = '24h'): Promise<EndpointStatsResponse> {
    const res = await apiClient.get<ApiResponse<EndpointStatsResponse>>(
      `/endpoints/${id}/stats?range=${range}`
    );
    return res.data.data!;
  },

  async getEndpointStatus(id: string) {
    const res = await apiClient.get(`/endpoints/${id}/status`);
    return res.data.data;
  },

  async getEndpointFailures(
    id: string,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResult<MonitoringCheck>> {
    const res = await apiClient.get<ApiResponse<PaginatedResult<MonitoringCheck>>>(
      `/endpoints/${id}/failures?page=${page}&limit=${limit}`
    );
    return res.data.data!;
  },

  async getEndpointChecks(
    id: string,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResult<MonitoringCheck>> {
    const res = await apiClient.get<ApiResponse<PaginatedResult<MonitoringCheck>>>(
      `/endpoints/${id}/checks?page=${page}&limit=${limit}`
    );
    return res.data.data!;
  },

  async getAlerts(page: number = 1, limit: number = 20): Promise<PaginatedResult<AlertEvent>> {
    const res = await apiClient.get<ApiResponse<PaginatedResult<AlertEvent>>>(
      `/alerts?page=${page}&limit=${limit}`
    );
    return res.data.data!;
  },

  async getEndpointAlerts(
    id: string,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResult<AlertEvent>> {
    const res = await apiClient.get<ApiResponse<PaginatedResult<AlertEvent>>>(
      `/endpoints/${id}/alerts?page=${page}&limit=${limit}`
    );
    return res.data.data!;
  },
};
