import { apiClient } from './api';
import { AuthResponse, User, ApiSuccessResponse } from '../types';

export const authService = {
  register: async (name: string, email: string, password: string): Promise<AuthResponse> => {
    const res = await apiClient.post<ApiSuccessResponse<AuthResponse>>('/auth/register', {
      name,
      email,
      password,
    });
    return res.data.data;
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const res = await apiClient.post<ApiSuccessResponse<AuthResponse>>('/auth/login', {
      email,
      password,
    });
    return res.data.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const res = await apiClient.get<ApiSuccessResponse<User>>('/auth/me');
    return res.data.data;
  },

  getAllUsers: async (): Promise<User[]> => {
    const res = await apiClient.get<ApiSuccessResponse<User[]>>('/auth/users');
    return res.data.data;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network failure on logout
    }
  },
};
