import { apiClient } from './client';
import { ApiResponse, PlatformStats, User, Role } from '../types';

export const adminApi = {
  getStats: async (): Promise<PlatformStats> => {
    const res = await apiClient.get<ApiResponse<PlatformStats>>('/admin/stats');
    return res.data.data;
  },

  getUsers: async (params?: { page?: number; limit?: number; search?: string; role?: Role }): Promise<{ items: User[]; pagination: ApiResponse<User[]>['pagination'] }> => {
    const res = await apiClient.get<ApiResponse<User[]>>('/admin/users', { params });
    return {
      items: res.data.data,
      pagination: res.data.pagination,
    };
  },

  updateUserRole: async (userId: string, role: Role): Promise<User> => {
    const res = await apiClient.patch<ApiResponse<User>>(`/admin/users/${userId}/role`, { role });
    return res.data.data;
  },
};
