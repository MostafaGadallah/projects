import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, ThemedText, LoadingView } from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/use-theme';
import { coursesApi, assignmentsApi, examsApi, notificationsApi, scheduleApi } from '@/services/api';
import { Course, Assignment, Exam, ScheduleItem } from '@/types/models';

export function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();

  const [coursesCount, setCoursesCount] = useState<number>(0);
  const [upcomingAssignments, setUpcomingAssignments] = useState<Assignment[]>([]);
  const [upcomingExams, setUpcomingExams] = useState<Exam[]>([]);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState<number>(0);
  const [todayClasses, setTodayClasses] = useState<ScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadDashboardData = useCallback(async () => {
    try {
      const dayOfWeek = new Date().getDay() || 7; // 1 = Mon ... 7 = Sun
      const [cRes, aRes, eRes, nRes, sRes] = await Promise.all([
        coursesApi.getCourses().catch(() => ({ data: [] })),
        assignmentsApi.getAssignments().catch(() => ({ data: [] })),
        examsApi.getExams().catch(() => ({ data: [] })),
        notificationsApi.getNotifications().catch(() => ({ data: { notifications: [], unreadCount: 0 } })),
        scheduleApi.getSchedule(dayOfWeek).catch(() => ({ data: [] })),
      ]);

      if (cRes.data && Array.isArray(cRes.data)) {
        setCoursesCount(cRes.data.length);
      }
      if (aRes.data && Array.isArray(aRes.data)) {
        setUpcomingAssignments(aRes.data.filter((a: Assignment) => !a.isCompleted).slice(0, 3));
      }
      if (eRes.data && Array.isArray(eRes.data)) {
        setUpcomingExams(eRes.data.slice(0, 3));
      }
      if (nRes.data && nRes.data.unreadCount !== undefined) {
        setUnreadNotifsCount(nRes.data.unreadCount);
      }
      if (sRes.data && Array.isArray(sRes.data)) {
        setTodayClasses(sRes.data);
      }
    } catch {} finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  return (
    <AppScreen scrollable>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.container}
      >
        {/* Welcome Header */}
        <View style={styles.header}>
          <View>
            <ThemedText type="title">
              Hello, {user?.name ? user.name.split(' ')[0] : 'Student'}!
            </ThemedText>
            <ThemedText type="default" themeColor="textSecondary">
              {user?.major || 'Campus Academic Dashboard'}
            </ThemedText>
          </View>

          <TouchableOpacity
            style={[styles.notifBadgeBtn, { backgroundColor: colors.surfaceSelected }]}
            onPress={() => router.push('/notifications')}
          >
            <Ionicons name="notifications-outline" size={24} color={colors.text} />
            {unreadNotifsCount > 0 && (
              <View style={[styles.badgeDot, { backgroundColor: colors.primary }]}>
                <ThemedText style={styles.badgeText}>{unreadNotifsCount}</ThemedText>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* AI Assistant Banner */}
        <AppCard
          variant="elevated"
          style={[styles.aiBanner, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/ai-assistant' as any)}
        >
          <View style={styles.aiBannerContent}>
            <Ionicons name="sparkles" size={28} color="#FFFFFF" />
            <View style={styles.aiBannerText}>
              <ThemedText type="subtitle" style={{ color: '#FFFFFF' }}>
                AI Study Assistant
              </ThemedText>
              <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.85)' }}>
                Ask questions, generate practice quizzes, & create study plans
              </ThemedText>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
          </View>
        </AppCard>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(tabs)/courses')}
          >
            <Ionicons name="book-outline" size={22} color={colors.primary} />
            <ThemedText type="title" style={styles.statVal}>
              {coursesCount}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Courses
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(tabs)/assignments')}
          >
            <Ionicons name="clipboard-outline" size={22} color={colors.primary} />
            <ThemedText type="title" style={styles.statVal}>
              {upcomingAssignments.length}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Pending Tasks
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/exams')}
          >
            <Ionicons name="fitness-outline" size={22} color={colors.warning} />
            <ThemedText type="title" style={styles.statVal}>
              {upcomingExams.length}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Upcoming Exams
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Today's Schedule */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">Today's Schedule</ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/schedule')} style={styles.viewAll}>
              <ThemedText type="link">View All</ThemedText>
            </TouchableOpacity>
          </View>

          {todayClasses.length === 0 ? (
            <AppCard variant="outlined" style={styles.emptyCard}>
              <ThemedText type="small" themeColor="textSecondary">
                No classes scheduled for today. Enjoy your day!
              </ThemedText>
            </AppCard>
          ) : (
            todayClasses.map((item) => (
              <AppCard key={item.id} variant="outlined" style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <Ionicons name="time-outline" size={18} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <ThemedText type="subtitle">{item.title}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {item.startTime} - {item.endTime} {item.location ? `• ${item.location}` : ''}
                    </ThemedText>
                  </View>
                </View>
              </AppCard>
            ))
          )}
        </View>

        {/* Upcoming Assignments */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">Upcoming Assignments</ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/assignments')} style={styles.viewAll}>
              <ThemedText type="link">View All</ThemedText>
            </TouchableOpacity>
          </View>

          {upcomingAssignments.length === 0 ? (
            <AppCard variant="outlined" style={styles.emptyCard}>
              <ThemedText type="small" themeColor="textSecondary">
                All assignments are completed! Great job.
              </ThemedText>
            </AppCard>
          ) : (
            upcomingAssignments.map((item) => (
              <AppCard key={item.id} variant="outlined" style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <Ionicons name="clipboard-outline" size={18} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <ThemedText type="subtitle">{item.title}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      Due: {new Date(item.dueDate).toLocaleDateString()}
                    </ThemedText>
                  </View>
                </View>
              </AppCard>
            ))
          )}
        </View>

        {/* Quick Links */}
        <View style={styles.actionContainer}>
          <AppButton
            title="Browse Courses"
            variant="outline"
            onPress={() => router.push('/(tabs)/courses')}
          />
          <AppButton
            title="Study Notes"
            variant="outline"
            onPress={() => router.push('/notes')}
          />
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  viewAll: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  container: {
    gap: 16,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  notifBadgeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  aiBanner: {
    padding: 16,
    borderRadius: 16,
  },
  aiBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  aiBannerText: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 20,
    marginVertical: 2,
  },
  section: {
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyCard: {
    padding: 14,
  },
  itemCard: {
    padding: 12,
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});
