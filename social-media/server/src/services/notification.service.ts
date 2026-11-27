import { notificationRepository, NotificationRepository } from '../repositories/notification.repository';

export class NotificationService {
  constructor(private notificationRepo: NotificationRepository = notificationRepository) {}

  async getUserNotifications(userId: string, page: number = 1, limit: number = 10) {
    const { notifications, total } = await this.notificationRepo.getUserNotifications(userId, page, limit);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async markAsRead(notificationId: string, userId: string) {
    await this.notificationRepo.markAsRead(notificationId, userId);
    return { message: 'Notification marked as read' };
  }

  async markAllAsRead(userId: string) {
    await this.notificationRepo.markAllAsRead(userId);
    return { message: 'All notifications marked as read' };
  }
}

export const notificationService = new NotificationService();
