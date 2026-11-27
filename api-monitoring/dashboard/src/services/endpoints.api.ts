import { apiClient } from './api';
import type { MonitoredEndpoint, ApiResponse } from '../types';

export interface CreateEndpointPayload {
  name: string;
  url: string;
  interval: number;
  isActive?: boolean;
}

export interface UpdateEndpointPayload {
  name?: string;
  url?: string;
  interval?: number;
  isActive?: boolean;
}

export const endpointsApi = {
  async getEndpoints(): Promise<MonitoredEndpoint[]> {
    const res = await apiClient.get<ApiResponse<MonitoredEndpoint[]>>('/endpoints');
    return res.data.data || [];
  },

  async getEndpointById(id: string): Promise<MonitoredEndpoint> {
    const res = await apiClient.get<ApiResponse<MonitoredEndpoint>>(`/endpoints/${id}`);
    return res.data.data!;
  },

  async createEndpoint(payload: CreateEndpointPayload): Promise<MonitoredEndpoint> {
    const res = await apiClient.post<ApiResponse<MonitoredEndpoint>>('/endpoints', payload);
    return res.data.data!;
  },

  async updateEndpoint(id: string, payload: UpdateEndpointPayload): Promise<MonitoredEndpoint> {
    const res = await apiClient.patch<ApiResponse<MonitoredEndpoint>>(`/endpoints/${id}`, payload);
    return res.data.data!;
  },

  async deleteEndpoint(id: string): Promise<void> {
    await apiClient.delete(`/endpoints/${id}`);
  },
};
