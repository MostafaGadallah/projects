import { api } from './api';
import { ApiResponse, ApiKey } from '../types';

export const apiKeyApi = {
  async getProjectApiKeys(projectId: string) {
    const res = await api.get<ApiResponse<{ keys: ApiKey[] }>>(`/api/projects/${projectId}/keys`);
    return res.data;
  },

  async createApiKey(projectId: string, data: { name: string; expiresInDays?: number }) {
    const res = await api.post<ApiResponse<{ apiKey: ApiKey; secretKey: string }>>(`/api/projects/${projectId}/keys`, data);
    return res.data;
  },

  async revokeApiKey(id: string) {
    const res = await api.post<ApiResponse<{ key: ApiKey; message: string }>>(`/api/keys/${id}/revoke`);
    return res.data;
  },

  async deleteApiKey(id: string) {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/api/keys/${id}`);
    return res.data;
  },
};
