import api from './api.config';
import { Cart, ApiResponse } from '../types';

export const cartService = {
  async getCart(): Promise<Cart> {
    const response = await api.get<ApiResponse<Cart>>('/cart');
    return response.data.data!;
  },

  async addItem(productId: string, quantity: number = 1): Promise<Cart> {
    const response = await api.post<ApiResponse<Cart>>('/cart/items', {
      productId,
      quantity,
    });
    return response.data.data!;
  },

  async updateItemQuantity(cartItemId: string, quantity: number): Promise<Cart> {
    const response = await api.patch<ApiResponse<Cart>>(`/cart/items/${cartItemId}`, {
      quantity,
    });
    return response.data.data!;
  },

  async removeItem(cartItemId: string): Promise<Cart> {
    const response = await api.delete<ApiResponse<Cart>>(`/cart/items/${cartItemId}`);
    return response.data.data!;
  },

  async clearCart(): Promise<Cart> {
    const response = await api.delete<ApiResponse<Cart>>('/cart');
    return response.data.data!;
  },
};
