import api from './api.config';
import { Product, ApiResponse } from '../types';

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
}

export interface ProductListResult {
  products: Product[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const productService = {
  async getProducts(params?: ProductQueryParams): Promise<ProductListResult> {
    const response = await api.get<ApiResponse<Product[]>>('/products', { params });
    return {
      products: response.data.data || [],
      meta: response.data.meta as any,
    };
  },

  async getProductById(id: string): Promise<Product> {
    const response = await api.get<ApiResponse<Product>>(`/products/${id}`);
    return response.data.data!;
  },

  async createProduct(data: Partial<Product>): Promise<Product> {
    const response = await api.post<ApiResponse<Product>>('/products', data);
    return response.data.data!;
  },

  async updateProduct(id: string, data: Partial<Product>): Promise<Product> {
    const response = await api.patch<ApiResponse<Product>>(`/products/${id}`, data);
    return response.data.data!;
  },

  async deleteProduct(id: string): Promise<void> {
    await api.delete(`/products/${id}`);
  },
};
