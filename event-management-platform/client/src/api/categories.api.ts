import { api } from './axios';
import { ApiResponse, Category } from '../types';

export const categoriesApi = {
  list: async (): Promise<Category[]> => {
    const res = await api.get<ApiResponse<Category[]>>('/categories');
    return res.data.data!;
  },

  getById: async (id: string): Promise<Category> => {
    const res = await api.get<ApiResponse<Category>>(`/categories/${id}`);
    return res.data.data!;
  },

  create: async (data: { name: string; slug: string; description?: string }): Promise<Category> => {
    const res = await api.post<ApiResponse<Category>>('/categories', data);
    return res.data.data!;
  },

  update: async (id: string, data: { name?: string; slug?: string; description?: string }): Promise<Category> => {
    const res = await api.put<ApiResponse<Category>>(`/categories/${id}`, data);
    return res.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/categories/${id}`);
  },
};
