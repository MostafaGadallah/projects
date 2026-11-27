import { api } from './api';
import { ApiResponse, User, ApiProject, GlobalAdminAnalytics } from '../types';

export const adminApi = {
  async getUsers(page: number = 1, limit: number = 50) {
    const res = await api.get<ApiResponse<{ users: User[] }>>('/api/admin/users', {
      params: { page, limit },
    });
    return res.data;
  },

  async updateUserStatus(id: string, status: 'ACTIVE' | 'SUSPENDED') {
    const res = await api.patch<ApiResponse<{ user: User; message: string }>>(`/api/admin/users/${id}/status`, { status });
    return res.data;
  },

  async getProjects(page: number = 1, limit: number = 50) {
    const res = await api.get<ApiResponse<{ projects: ApiProject[] }>>('/api/admin/projects', {
      params: { page, limit },
    });
    return res.data;
  },

  async getGlobalAnalytics() {
    const res = await api.get<ApiResponse<GlobalAdminAnalytics>>('/api/admin/analytics');
    return res.data;
  },
};
