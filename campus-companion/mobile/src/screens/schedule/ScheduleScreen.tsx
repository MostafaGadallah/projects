import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, AppInput, ThemedText, LoadingView, EmptyState, ErrorState } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { scheduleApi, coursesApi } from '@/services/api';
import { ScheduleItem, Course } from '@/types/models';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ScheduleScreen() {
  const { colors } = useTheme();
  const [selectedDay, setSelectedDay] = useState<number>(1); // 1 = Monday
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State for adding new item
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [location, setLocation] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSchedule = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await scheduleApi.getSchedule(selectedDay);
      if (res.success && Array.isArray(res.data)) {
        setSchedule(res.data);
      } else {
        setSchedule([]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load schedule items');
    } finally {
      setIsLoading(false);
    }
  }, [selectedDay]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  useEffect(() => {
    async function loadCourses() {
      try {
        const res = await coursesApi.getCourses();
        if (res.success && Array.isArray(res.data)) {
          setCourses(res.data);
        }
      } catch {}
    }
    loadCourses();
  }, []);

  const handleCreate = async () => {
    if (!title.trim()) return;
    setIsSubmitting(true);
    try {
      await scheduleApi.createScheduleItem({
        title: title.trim(),
        dayOfWeek: selectedDay,
        startTime,
        endTime,
        location: location.trim() || undefined,
        courseId: selectedCourseId || undefined,
      });
      setTitle('');
      setLocation('');
      setModalVisible(false);
      fetchSchedule();
    } catch (err: any) {
      setError(err.message || 'Failed to create schedule item');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await scheduleApi.deleteScheduleItem(id);
      setSchedule((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete schedule item');
    }
  };

  const getCourseCode = (courseId?: string) => {
    if (!courseId) return null;
    const course = courses.find((c) => c.id === courseId);
    return course ? course.code : null;
  };

  return (
    <AppScreen scrollable={false}>
      <View style={styles.headerRow}>
        <View>
          <ThemedText type="title">Weekly Schedule</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Manage your daily classes and timetable
          </ThemedText>
        </View>
        <AppButton
          title="+ Add"
          variant="primary"
          size="sm"
          onPress={() => setModalVisible(true)}
        />
      </View>

      {/* Day Selector */}
      <View style={styles.daySelectorRow}>
        {DAYS.map((dayName, idx) => {
          const dayNum = idx + 1;
          const isSelected = selectedDay === dayNum;
          return (
            <TouchableOpacity
              key={dayName}
              style={[
                styles.dayChip,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setSelectedDay(dayNum)}
            >
              <ThemedText
                type="smallBold"
                style={{ color: isSelected ? '#FFFFFF' : colors.text }}
              >
                {dayName}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <LoadingView message="Loading schedule..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchSchedule} />
      ) : schedule.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="calendar-outline" size={48} color={colors.primary} />}
          title="No classes scheduled"
          description={`You have no schedule events for ${DAYS[selectedDay - 1]}`}
          actionLabel="Add Schedule Event"
          onAction={() => setModalVisible(true)}
        />
      ) : (
        <FlatList
          data={schedule}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const courseCode = getCourseCode(item.courseId);
            return (
              <AppCard variant="outlined" style={styles.eventCard}>
                <View style={styles.eventContent}>
                  <View style={styles.timeBadge}>
                    <Ionicons name="time-outline" size={16} color={colors.primary} />
                    <ThemedText type="smallBold" themeColor="primary" style={styles.timeText}>
                      {item.startTime} - {item.endTime}
                    </ThemedText>
                  </View>
                  <ThemedText type="subtitle" style={styles.eventTitle}>
                    {item.title}
                  </ThemedText>
                  {courseCode && (
                    <ThemedText type="smallBold" themeColor="primary">
                      Course: {courseCode}
                    </ThemedText>
                  )}
                  {item.location && (
                    <View style={styles.locationRow}>
                      <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                      <ThemedText type="small" themeColor="textSecondary">
                        {item.location}
                      </ThemedText>
                    </View>
                  )}
                </View>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={20} color={colors.error} />
                </TouchableOpacity>
              </AppCard>
            );
          }}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Add Schedule Item Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              Add Class / Event
            </ThemedText>

            <AppInput
              label="Event / Class Title"
              placeholder="e.g. Data Structures Lecture"
              value={title}
              onChangeText={setTitle}
            />

            <View style={styles.row}>
              <View style={styles.halfCol}>
                <AppInput
                  label="Start Time"
                  placeholder="09:00"
                  value={startTime}
                  onChangeText={setStartTime}
                />
              </View>
              <View style={styles.halfCol}>
                <AppInput
                  label="End Time"
                  placeholder="10:30"
                  value={endTime}
                  onChangeText={setEndTime}
                />
              </View>
            </View>

            <AppInput
              label="Location / Room"
              placeholder="e.g. Hall B3 or Online"
              value={location}
              onChangeText={setLocation}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
              />
              <AppButton
                title="Save Event"
                variant="primary"
                loading={isSubmitting}
                onPress={handleCreate}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  daySelectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  dayChip: {
    minHeight: 44,
    minWidth: 44,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContainer: {
    gap: 12,
    paddingBottom: 24,
  },
  eventCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eventContent: {
    flex: 1,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  timeText: {
    marginLeft: 2,
  },
  eventTitle: {
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  deleteBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCol: {
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
});
