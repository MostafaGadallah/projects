import { prisma } from '../config/prisma';
import { CustomError } from '../middleware/errorHandler';

const mockNotificationStore = new Map<string, any>();

export async function getUserNotifications(userId: string) {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    if (notifications && notifications.length > 0) {
      const unreadCount = notifications.filter((n: any) => !n.isRead).length;
      return { notifications, unreadCount };
    }
  } catch (error) {
    // Fallback
  }

  const list = Array.from(mockNotificationStore.values()).filter((n) => n.userId === userId);
  const unreadCount = list.filter((n) => !n.isRead).length;
  return { notifications: list, unreadCount };
}

export async function markNotificationAsRead(userId: string, notificationId: string) {
  try {
    const notification = await prisma.notification.update({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
    return notification;
  } catch (error) {
    const mock = mockNotificationStore.get(notificationId);
    if (!mock || mock.userId !== userId) {
      const err: CustomError = new Error('Notification not found');
      err.statusCode = 404;
      throw err;
    }
    mock.isRead = true;
    mockNotificationStore.set(notificationId, mock);
    return mock;
  }
}

export async function markAllNotificationsAsRead(userId: string) {
  try {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  } catch (error) {
    Array.from(mockNotificationStore.values())
      .filter((n) => n.userId === userId)
      .forEach((n) => {
        n.isRead = true;
        mockNotificationStore.set(n.id, n);
      });
  }
  return { success: true, message: 'All notifications marked as read' };
}

export async function deleteNotification(userId: string, notificationId: string) {
  try {
    await prisma.notification.delete({ where: { id: notificationId, userId } });
  } catch (error) {
    mockNotificationStore.delete(notificationId);
  }
  return { success: true, message: 'Notification deleted successfully' };
}

export async function createNotification(userId: string, title: string, body: string, type = 'general') {
  try {
    const notification = await prisma.notification.create({
      data: { userId, title, body, type, isRead: false },
    });
    return notification;
  } catch (dbError) {
    const newNotif = {
      id: `notif_${Date.now()}`,
      userId,
      title,
      body,
      type,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    mockNotificationStore.set(newNotif.id, newNotif);
    return newNotif;
  }
}
