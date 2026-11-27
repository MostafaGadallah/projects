import { apiClient } from './client';

export interface AssignDriverPayload {
  driverId: string;
  note?: string;
}

export interface UpdateDriverStatusPayload {
  active?: boolean;
  availabilityStatus?: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
  vehicleType?: string;
  vehiclePlate?: string;
}

export const adminApi = {
  getStats: async () => {
    const response = await apiClient.get('/admin/stats');
    return response.data;
  },

  listDrivers: async () => {
    const response = await apiClient.get('/admin/drivers');
    return response.data;
  },

  getDriverById: async (id: string) => {
    const response = await apiClient.get(`/admin/drivers/${id}`);
    return response.data;
  },

  updateDriverStatus: async (id: string, payload: UpdateDriverStatusPayload) => {
    const response = await apiClient.patch(`/admin/drivers/${id}/status`, payload);
    return response.data;
  },

  assignDriver: async (deliveryId: string, payload: AssignDriverPayload) => {
    const response = await apiClient.post(`/admin/deliveries/${deliveryId}/assign`, payload);
    return response.data;
  },

  reassignDriver: async (deliveryId: string, payload: AssignDriverPayload) => {
    const response = await apiClient.post(`/admin/deliveries/${deliveryId}/reassign`, payload);
    return response.data;
  },

  getAllDeliveries: async (params?: { status?: string; page?: number; limit?: number }) => {
    const response = await apiClient.get('/admin/deliveries', { params });
    return response.data;
  },
};
