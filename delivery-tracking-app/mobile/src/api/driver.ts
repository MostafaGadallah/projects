import { apiClient } from './client';
import { mapDeliveryResponse } from '../lib/statusHistory';

export interface SubmitTrackingPayload {
  latitude: number;
  longitude: number;
  status?: string;
  note?: string;
}

export const driverApi = {
  getAssignedDeliveries: async (status?: string) => {
    const response = await apiClient.get('/driver/deliveries', { params: { status } });
    return response.data;
  },

  getDeliveryById: async (id: string) => {
    const response = await apiClient.get(`/driver/deliveries/${id}`);
    return mapDeliveryResponse(response.data);
  },

  acceptAssignment: async (id: string) => {
    const response = await apiClient.post(`/driver/deliveries/${id}/accept`);
    return response.data;
  },

  rejectAssignment: async (id: string) => {
    const response = await apiClient.post(`/driver/deliveries/${id}/reject`);
    return response.data;
  },

  updateStatus: async (id: string, status: string, note?: string) => {
    const response = await apiClient.patch(`/driver/deliveries/${id}/status`, { status, note });
    return response.data;
  },

  submitTracking: async (id: string, payload: SubmitTrackingPayload) => {
    const response = await apiClient.post(`/driver/deliveries/${id}/tracking`, payload);
    return response.data;
  },
};
