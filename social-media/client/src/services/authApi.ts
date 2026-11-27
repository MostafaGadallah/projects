import { api } from './api';
import type { User, ApiResponse } from '../types';

export interface RegisterPayload {
  email: string;
  username: string;
  displayName: string;
  password: string;
}

export interface LoginPayload {
  login: string;
  password: string;
}

export interface AuthResponseData {
  user: User;
  token: string;
}

export const authApi = {
  register: async (payload: RegisterPayload): Promise<AuthResponseData> => {
    const response = await api.post<ApiResponse<AuthResponseData>>('/auth/register', payload);
    return response.data.data;
  },

  login: async (payload: LoginPayload): Promise<AuthResponseData> => {
    const response = await api.post<ApiResponse<AuthResponseData>>('/auth/login', payload);
    return response.data.data;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getMe: async (): Promise<User> => {
    const response = await api.get<ApiResponse<{ user: User }>>('/auth/me');
    return response.data.data.user;
  },
};
