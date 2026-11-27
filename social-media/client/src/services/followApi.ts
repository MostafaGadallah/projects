import { api } from './api';
import type { User, ApiResponse, PaginationMeta } from '../types';

export interface FollowResponseData {
  userId: string;
  isFollowing: boolean;
}

export const followApi = {
  followUser: async (userId: string): Promise<FollowResponseData> => {
    const response = await api.post<ApiResponse<FollowResponseData>>(`/users/${userId}/follow`);
    return response.data.data;
  },

  unfollowUser: async (userId: string): Promise<FollowResponseData> => {
    const response = await api.delete<ApiResponse<FollowResponseData>>(`/users/${userId}/follow`);
    return response.data.data;
  },

  getFollowers: async (
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ followers: User[]; pagination: PaginationMeta }> => {
    const response = await api.get<ApiResponse<User[]>>(`/users/${userId}/followers`, {
      params: { page, limit },
    });
    return {
      followers: response.data.data,
      pagination: response.data.pagination!,
    };
  },

  getFollowing: async (
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ following: User[]; pagination: PaginationMeta }> => {
    const response = await api.get<ApiResponse<User[]>>(`/users/${userId}/following`, {
      params: { page, limit },
    });
    return {
      following: response.data.data,
      pagination: response.data.pagination!,
    };
  },
};
