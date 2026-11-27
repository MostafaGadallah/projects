import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, AppInput, ThemedText, LoadingView, EmptyState, ErrorState } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { coursesApi } from '@/services/api';
import { Course } from '@/types/models';

export function CoursesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State for create course
  const [modalVisible, setModalVisible] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [location, setLocation] = useState('');
  const [credits, setCredits] = useState('3');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCourses = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await coursesApi.getCourses();
      if (res.success && Array.isArray(res.data)) {
        setCourses(res.data);
      } else {
        setCourses([]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const handleCreateCourse = async () => {
    if (!code.trim() || !title.trim()) return;
    setIsSubmitting(true);
    try {
      await coursesApi.createCourse({
        code: code.trim().toUpperCase(),
        title: title.trim(),
        instructor: instructor.trim() || undefined,
        location: location.trim() || undefined,
        credits: parseInt(credits) || 3,
      });
      setCode('');
      setTitle('');
      setInstructor('');
      setLocation('');
      setModalVisible(false);
      fetchCourses();
    } catch (err: any) {
      setError(err.message || 'Failed to create course');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppScreen scrollable={false}>
      <View style={styles.headerRow}>
        <View>
          <ThemedText type="title">Courses</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Your registered academic courses
          </ThemedText>
        </View>
        <AppButton
          title="+ Add Course"
          variant="primary"
          size="sm"
          onPress={() => setModalVisible(true)}
        />
      </View>

      {isLoading ? (
        <LoadingView message="Loading courses..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCourses} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="book-outline" size={48} color={colors.primary} />}
          title="No Courses Enrolled"
          description="You are not currently enrolled in any courses."
          actionLabel="Add Course"
          onAction={() => setModalVisible(true)}
        />
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AppCard
              variant="outlined"
              onPress={() =>
                router.push({
                  pathname: '/course-details',
                  params: { courseId: item.id },
                })
              }
              style={styles.courseCard}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.codeBadge, { backgroundColor: colors.primaryLight }]}>
                  <ThemedText type="smallBold" style={{ color: colors.primary }}>
                    {item.code}
                  </ThemedText>
                </View>
                {item.credits && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {item.credits} Credits
                  </ThemedText>
                )}
              </View>

              <ThemedText type="subtitle" style={styles.courseTitle}>
                {item.title}
              </ThemedText>

              {item.instructor && (
                <View style={styles.infoRow}>
                  <Ionicons name="person-outline" size={14} color={colors.textSecondary} />
                  <ThemedText type="small" themeColor="textSecondary">
                    Prof. {item.instructor}
                  </ThemedText>
                </View>
              )}

              {item.location && (
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                  <ThemedText type="small" themeColor="textSecondary">
                    {item.location}
                  </ThemedText>
                </View>
              )}
            </AppCard>
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Add Course Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              Add New Course
            </ThemedText>

            <AppInput
              label="Course Code"
              placeholder="e.g. CS101"
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
            />

            <AppInput
              label="Course Title"
              placeholder="e.g. Intro to Computer Science"
              value={title}
              onChangeText={setTitle}
            />

            <AppInput
              label="Instructor Name"
              placeholder="e.g. Dr. Alan Turing"
              value={instructor}
              onChangeText={setInstructor}
            />

            <AppInput
              label="Location / Room"
              placeholder="e.g. Hall 101"
              value={location}
              onChangeText={setLocation}
            />

            <AppInput
              label="Credits"
              placeholder="3"
              keyboardType="numeric"
              value={credits}
              onChangeText={setCredits}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
              />
              <AppButton
                title="Create"
                variant="primary"
                loading={isSubmitting}
                onPress={handleCreateCourse}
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
  courseCard: {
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
    paddingVertical: 4,
    borderRadius: 8,
  },
  courseTitle: {
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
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
