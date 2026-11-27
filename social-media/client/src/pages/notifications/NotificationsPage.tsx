import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { notificationApi } from '../../services/notificationApi';
import { useSocket } from '../../context/SocketContext';
import type { NotificationItem } from '../../types';
import { Bell, Heart, UserPlus, MessageSquare, CheckCheck } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { resetUnreadCount, latestNotification } = useSocket();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchNotifications = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const { notifications: list } = await notificationApi.getNotifications(1, 30);
      setNotifications(list);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to load notifications.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Prepend real-time incoming notification
  useEffect(() => {
    if (latestNotification) {
      setNotifications((prev) => [latestNotification, ...prev]);
    }
  }, [latestNotification]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
    } catch (_e) {}
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: new Date().toISOString() }))
      );
      resetUnreadCount();
    } catch (_e) {}
  };

  const renderIcon = (type: string) => {
    switch (type) {
      case 'LIKE':
        return <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />;
      case 'FOLLOW':
        return <UserPlus className="w-4 h-4 text-purple-400" />;
      case 'COMMENT':
        return <MessageSquare className="w-4 h-4 text-indigo-400" />;
      default:
        return <Bell className="w-4 h-4 text-purple-400" />;
    }
  };

  const renderText = (n: NotificationItem) => {
    const actorName = n.actor?.displayName || 'Someone';
    switch (n.type) {
      case 'LIKE':
        return `${actorName} liked your post.`;
      case 'FOLLOW':
        return `${actorName} started following you.`;
      case 'COMMENT':
        return `${actorName} commented on your post.`;
      default:
        return `${actorName} interacted with you.`;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (_e) {
      return '';
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-zinc-100 text-left">Notifications</h2>
          {notifications.some((n) => !n.readAt) && (
            <Button variant="ghost" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="w-4 h-4 mr-1 text-purple-400" />
              Mark all read
            </Button>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 bg-zinc-900/50 border border-zinc-800/60 rounded-2xl animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {/* Notifications List */}
        {!isLoading && notifications.length > 0 && (
          <div className="flex flex-col gap-2.5">
            {notifications.map((n) => {
              const isUnread = !n.readAt;

              return (
                <div
                  key={n.id}
                  onClick={() => isUnread && handleMarkAsRead(n.id)}
                  className={`p-4 border rounded-2xl flex items-center justify-between gap-4 transition-all duration-150 text-left cursor-pointer ${
                    isUnread
                      ? 'bg-purple-950/20 border-purple-500/30'
                      : 'bg-zinc-900/50 border-zinc-800/60 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3.5 overflow-hidden">
                    <div className="relative">
                      <Avatar
                        src={n.actor?.avatarUrl}
                        name={n.actor?.displayName || 'User'}
                        size="md"
                      />
                      <div className="absolute -bottom-1 -right-1 p-1 bg-zinc-900 border border-zinc-800 rounded-full">
                        {renderIcon(n.type)}
                      </div>
                    </div>

                    <div className="flex flex-col overflow-hidden">
                      <p className="text-xs text-zinc-200 font-medium leading-relaxed">
                        {renderText(n)}
                      </p>
                      <span className="text-[11px] text-zinc-500 mt-0.5">
                        {formatDate(n.createdAt)}
                      </span>
                    </div>
                  </div>

                  {n.postId && (
                    <Link
                      to={`/posts/${n.postId}`}
                      className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs rounded-xl font-medium shrink-0"
                    >
                      View
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && notifications.length === 0 && !errorMsg && (
          <div className="py-16 text-center text-xs text-zinc-500">
            No notifications yet. Activity on your posts and profile will show up here!
          </div>
        )}
      </div>
    </MainLayout>
  );
};
