import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, ThemedText, LoadingView, EmptyState, ErrorState } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { notificationsApi } from '@/services/api';
import { NotificationItem } from '@/types/models';

export function NotificationsScreen() {
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await notificationsApi.getNotifications();
      if (res.success && res.data) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err: any) {
      setError(err.message || 'Failed to update notification');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err: any) {
      setError(err.message || 'Failed to mark all as read');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationsApi.deleteNotification(id);
      setNotifications((prev) => {
        const target = prev.find((n) => n.id === id);
        if (target && !target.isRead) {
          setUnreadCount((count) => Math.max(0, count - 1));
        }
        return prev.filter((n) => n.id !== id);
      });
    } catch (err: any) {
      setError(err.message || 'Failed to delete notification');
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'assignment':
        return 'clipboard-outline';
      case 'exam':
        return 'fitness-outline';
      case 'schedule':
        return 'calendar-outline';
      default:
        return 'notifications-outline';
    }
  };

  return (
    <AppScreen scrollable={false}>
      <View style={styles.headerRow}>
        <View>
          <ThemedText type="title">Notifications</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {unreadCount > 0 ? `${unreadCount} unread message(s)` : 'All caught up!'}
          </ThemedText>
        </View>
        {unreadCount > 0 && (
          <AppButton
            title="Mark All Read"
            variant="outline"
            size="sm"
            onPress={handleMarkAllAsRead}
          />
        )}
      </View>

      {isLoading ? (
        <LoadingView message="Loading notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchNotifications} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="notifications-off-outline" size={48} color={colors.primary} />}
          title="No Notifications"
          description="You don't have any notifications right now."
        />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AppCard
              variant="outlined"
              style={[
                styles.notifCard,
                !item.isRead && { backgroundColor: colors.surfaceSelected, borderColor: colors.primary },
              ]}
              onPress={() => !item.isRead && handleMarkAsRead(item.id)}
            >
              <View style={styles.cardHeader}>
                <View style={styles.typeRow}>
                  <Ionicons name={getTypeIcon(item.type)} size={18} color={colors.primary} />
                  <ThemedText type="subtitle" style={styles.titleText}>
                    {item.title}
                  </ThemedText>
                </View>
                {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
              </View>

              <ThemedText type="default" themeColor="textSecondary" style={styles.bodyText}>
                {item.body}
              </ThemedText>

              <View style={styles.cardFooter}>
                <ThemedText type="small" themeColor="textSecondary">
                  {new Date(item.createdAt).toLocaleString()}
                </ThemedText>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            </AppCard>
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  listContainer: {
    gap: 12,
    paddingBottom: 24,
  },
  notifCard: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  titleText: {
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  bodyText: {
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deleteBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
