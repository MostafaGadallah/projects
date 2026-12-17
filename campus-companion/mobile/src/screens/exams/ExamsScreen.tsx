import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, AppInput, ThemedText, LoadingView, EmptyState, ErrorState } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { examsApi, coursesApi } from '@/services/api';
import { Exam, Course } from '@/types/models';

export function ExamsScreen() {
  const { colors } = useTheme();
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State for create exam
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [examDate, setExamDate] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('120');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchExams = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await examsApi.getExams();
      if (res.success && Array.isArray(res.data)) {
        setExams(res.data);
      } else {
        setExams([]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load exams');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  useEffect(() => {
    async function loadCourses() {
      try {
        const res = await coursesApi.getCourses();
        if (res.success && Array.isArray(res.data)) {
          setCourses(res.data);
          if (res.data.length > 0) setSelectedCourseId(res.data[0].id);
        }
      } catch {}
    }
    loadCourses();
  }, []);

  const handleCreateExam = async () => {
    if (!title.trim() || !selectedCourseId) return;
    setIsSubmitting(true);
    try {
      await examsApi.createExam({
        title: title.trim(),
        courseId: selectedCourseId,
        location: location.trim() || undefined,
        examDate: examDate || new Date(Date.now() + 86400000 * 7).toISOString(),
        durationMinutes: parseInt(durationMinutes) || 120,
      });
      setTitle('');
      setLocation('');
      setModalVisible(false);
      fetchExams();
    } catch (err: any) {
      setError(err.message || 'Failed to create exam schedule');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await examsApi.deleteExam(id);
      setExams((prev) => prev.filter((e) => e.id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete exam');
    }
  };

  const getCourseCode = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    return course ? course.code : 'Course';
  };

  const sortedExams = [...exams].sort(
    (a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime()
  );

  return (
    <AppScreen scrollable={false}>
      <View style={styles.headerRow}>
        <View>
          <ThemedText type="title">Upcoming Exams</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Manage test dates, locations, and durations
          </ThemedText>
        </View>
        <AppButton
          title="+ Add Exam"
          variant="primary"
          size="sm"
          onPress={() => setModalVisible(true)}
        />
      </View>

      {isLoading ? (
        <LoadingView message="Loading exam schedule..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchExams} />
      ) : sortedExams.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="fitness-outline" size={48} color={colors.primary} />}
          title="No Scheduled Exams"
          description="You have no upcoming midterms or final exams."
          actionLabel="Add Exam"
          onAction={() => setModalVisible(true)}
        />
      ) : (
        <FlatList
          data={sortedExams}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AppCard variant="outlined" style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={[styles.codeBadge, { backgroundColor: colors.primaryLight }]}>
                  <ThemedText type="smallBold" style={{ color: colors.primary }}>
                    {getCourseCode(item.courseId)}
                  </ThemedText>
                </View>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                </TouchableOpacity>
              </View>

              <ThemedText type="subtitle" style={styles.examTitle}>
                {item.title}
              </ThemedText>

              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
                <ThemedText type="small" themeColor="textSecondary">
                  Date: {new Date(item.examDate).toLocaleDateString()}
                </ThemedText>
              </View>

              {item.location && (
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                  <ThemedText type="small" themeColor="textSecondary">
                    Venue: {item.location}
                  </ThemedText>
                </View>
              )}

              {item.durationMinutes && (
                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                  <ThemedText type="small" themeColor="textSecondary">
                    Duration: {item.durationMinutes} mins
                  </ThemedText>
                </View>
              )}
            </AppCard>
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Add Exam Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              Add Exam Schedule
            </ThemedText>

            <AppInput
              label="Exam Title"
              placeholder="e.g. Midterm Examination"
              value={title}
              onChangeText={setTitle}
            />

            <AppInput
              label="Venue / Location"
              placeholder="e.g. Auditorium A"
              value={location}
              onChangeText={setLocation}
            />

            <AppInput
              label="Duration (Minutes)"
              placeholder="120"
              keyboardType="numeric"
              value={durationMinutes}
              onChangeText={setDurationMinutes}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
              />
              <AppButton
                title="Save Exam"
                variant="primary"
                loading={isSubmitting}
                onPress={handleCreateExam}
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
  listContainer: {
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  codeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  examTitle: {
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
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
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
});
