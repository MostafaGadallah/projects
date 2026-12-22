import { prisma } from '../config/prisma';
import { httpError } from '../utils/errors';

export async function getUserNotifications(userId: string) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return { notifications, unreadCount };
}

async function requireOwnNotification(userId: string, notificationId: string) {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
    select: { id: true },
  });

  if (!notification) throw httpError(404, 'Notification not found');
  return notification;
}

export async function markNotificationAsRead(userId: string, notificationId: string) {
  await requireOwnNotification(userId, notificationId);
  return prisma.notification.update({ where: { id: notificationId }, data: { isRead: true } });
}

export async function markAllNotificationsAsRead(userId: string) {
  const { count } = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });

  return { success: true, message: 'All notifications marked as read', updated: count };
}

export async function deleteNotification(userId: string, notificationId: string) {
  await requireOwnNotification(userId, notificationId);
  await prisma.notification.delete({ where: { id: notificationId } });
  return { success: true, message: 'Notification deleted successfully' };
}

export async function createNotification(userId: string, title: string, body: string, type = 'general') {
  return prisma.notification.create({
    data: { userId, title, body, type, isRead: false },
  });
}
