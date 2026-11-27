import api from './api.config';
import { Category, ApiResponse } from '../types';

export const categoryService = {
  async getCategories(): Promise<Category[]> {
    const response = await api.get<ApiResponse<Category[]>>('/categories');
    return response.data.data || [];
  },

  async getCategoryById(id: string): Promise<Category> {
    const response = await api.get<ApiResponse<Category>>(`/categories/${id}`);
    return response.data.data!;
  },

  async createCategory(data: { name: string; slug: string; description?: string }): Promise<Category> {
    const response = await api.post<ApiResponse<Category>>('/categories', data);
    return response.data.data!;
  },

  async updateCategory(id: string, data: Partial<Category>): Promise<Category> {
    const response = await api.patch<ApiResponse<Category>>(`/categories/${id}`, data);
    return response.data.data!;
  },

  async deleteCategory(id: string): Promise<void> {
    await api.delete(`/categories/${id}`);
  },
};
