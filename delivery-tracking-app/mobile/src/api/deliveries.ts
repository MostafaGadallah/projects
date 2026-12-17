import { apiClient } from './client';
import { mapDeliveryResponse } from '../lib/statusHistory';

export interface CreateDeliveryPayload {
  pickupAddressText: string;
  deliveryAddressText: string;
  recipientName: string;
  recipientPhone: string;
  packageDescription: string;
  packageWeight?: number;
  deliveryFee?: number;
  pickupAddressId?: string;
  deliveryAddressId?: string;
  estimatedDeliveryTime?: string;
}

export const deliveriesApi = {
  createDelivery: async (payload: CreateDeliveryPayload) => {
    const response = await apiClient.post('/deliveries', payload);
    return response.data;
  },

  getCustomerDeliveries: async (params?: { status?: string; page?: number; limit?: number }) => {
    const response = await apiClient.get('/deliveries', { params });
    return response.data;
  },

  getDeliveryById: async (id: string) => {
    const response = await apiClient.get(`/deliveries/${id}`);
    return mapDeliveryResponse(response.data);
  },

  cancelDelivery: async (id: string, note?: string) => {
    const response = await apiClient.post(`/deliveries/${id}/cancel`, { note });
    return response.data;
  },

  updateDeliveryStatus: async (id: string, status: string, note?: string) => {
    const response = await apiClient.patch(`/deliveries/${id}/status`, { status, note });
    return response.data;
  },
};
