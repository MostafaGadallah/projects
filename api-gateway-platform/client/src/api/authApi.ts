import { api } from './api';
import { ApiResponse, User } from '../types';

export const authApi = {
  async register(data: { name: string; email: string; password: string; role?: string }) {
    const res = await api.post<ApiResponse<{ user: User; token: string }>>('/api/auth/register', data);
    return res.data;
  },

  async login(data: { email: string; password: string }) {
    const res = await api.post<ApiResponse<{ user: User; token: string }>>('/api/auth/login', data);
    return res.data;
  },

  async getMe() {
    const res = await api.get<ApiResponse<{ user: User }>>('/api/auth/me');
    return res.data;
  },
};
