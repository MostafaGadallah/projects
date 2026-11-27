import { api } from './api';
import { ApiResponse, ApiProject, RateLimitPolicy } from '../types';

export const projectApi = {
  async getProjects() {
    const res = await api.get<ApiResponse<{ projects: ApiProject[] }>>('/api/projects');
    return res.data;
  },

  async getProjectById(id: string) {
    const res = await api.get<ApiResponse<{ project: ApiProject }>>(`/api/projects/${id}`);
    return res.data;
  },

  async createProject(data: { name: string; description?: string }) {
    const res = await api.post<ApiResponse<{ project: ApiProject }>>('/api/projects', data);
    return res.data;
  },

  async updateProject(id: string, data: { name?: string; description?: string; status?: 'ACTIVE' | 'DISABLED' }) {
    const res = await api.patch<ApiResponse<{ project: ApiProject }>>(`/api/projects/${id}`, data);
    return res.data;
  },

  async deleteProject(id: string) {
    const res = await api.delete<ApiResponse<{ message: string }>>(`/api/projects/${id}`);
    return res.data;
  },

  async getRateLimitPolicy(projectId: string) {
    const res = await api.get<ApiResponse<{ policy: RateLimitPolicy }>>(`/api/projects/${projectId}/rate-limit`);
    return res.data;
  },

  async updateRateLimitPolicy(projectId: string, data: { requestsPerWindow: number; windowSeconds: number; enabled?: boolean }) {
    const res = await api.put<ApiResponse<{ policy: RateLimitPolicy }>>(`/api/projects/${projectId}/rate-limit`, data);
    return res.data;
  },
};
