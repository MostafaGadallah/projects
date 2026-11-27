import { apiClient } from './client';

export const trackingApi = {
  getTrackingInfo: async (trackingNumber: string) => {
    const response = await apiClient.get(`/tracking/${trackingNumber.trim()}`);
    return response.data;
  },
};
