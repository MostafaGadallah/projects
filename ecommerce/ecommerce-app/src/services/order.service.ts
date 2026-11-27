import api from './api.config';
import { Order, OrderStatus, ApiResponse } from '../types';

export interface CheckoutPayload {
  shippingAddress: string;
  city: string;
  phone: string;
  notes?: string;
}

export const orderService = {
  async checkout(payload: CheckoutPayload): Promise<Order> {
    const response = await api.post<ApiResponse<Order>>('/orders', payload);
    return response.data.data!;
  },

  async getUserOrders(): Promise<Order[]> {
    const response = await api.get<ApiResponse<Order[]>>('/orders');
    return response.data.data || [];
  },

  async getOrderById(id: string): Promise<Order> {
    const response = await api.get<ApiResponse<Order>>(`/orders/${id}`);
    return response.data.data!;
  },

  // Admin APIs
  async getAllOrdersAdmin(): Promise<Order[]> {
    const response = await api.get<ApiResponse<Order[]>>('/orders/admin/all');
    return response.data.data || [];
  },

  async updateOrderStatusAdmin(id: string, status: OrderStatus): Promise<Order> {
    const response = await api.patch<ApiResponse<Order>>(`/orders/admin/${id}/status`, {
      status,
    });
    return response.data.data!;
  },
};
