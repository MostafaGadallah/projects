import { api } from './api';
import type { NotificationItem, ApiResponse, PaginationMeta } from '../types';

export const notificationApi = {
  getNotifications: async (
    page: number = 1,
    limit: number = 10
  ): Promise<{ notifications: NotificationItem[]; pagination: PaginationMeta }> => {
    const response = await api.get<ApiResponse<NotificationItem[]>>('/notifications', {
      params: { page, limit },
    });
    return {
      notifications: response.data.data,
      pagination: response.data.pagination!,
    };
  },

  markAsRead: async (id: string): Promise<void> => {
    await api.patch(`/notifications/${id}/read`);
  },

  markAllAsRead: async (): Promise<void> => {
    await api.patch('/notifications/read-all');
  },
};
