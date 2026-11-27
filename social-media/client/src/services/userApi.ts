import { api } from './api';
import type { User, ApiResponse, PaginationMeta } from '../types';

export interface UpdateProfilePayload {
  displayName?: string;
  bio?: string | null;
  avatarUrl?: string | null;
}

export const userApi = {
  getProfile: async (username: string): Promise<User> => {
    const response = await api.get<ApiResponse<User>>(`/users/${username}`);
    return response.data.data;
  },

  updateProfile: async (payload: UpdateProfilePayload): Promise<User> => {
    const response = await api.patch<ApiResponse<User>>('/users/me', payload);
    return response.data.data;
  },

  searchUsers: async (
    query: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ users: User[]; pagination: PaginationMeta }> => {
    const response = await api.get<ApiResponse<User[]>>(`/users/search`, {
      params: { q: query, page, limit },
    });
    return {
      users: response.data.data,
      pagination: response.data.pagination!,
    };
  },
};
