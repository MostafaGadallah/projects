import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, ThemedText, LoadingView, ErrorState } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { coursesApi, assignmentsApi, examsApi } from '@/services/api';
import { Course, Assignment, Exam } from '@/types/models';

export default function CourseDetailsRoute() {
  const { courseId } = useLocalSearchParams<{ courseId?: string }>();
  const { colors } = useTheme();

  const [course, setCourse] = useState<Course | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDetails() {
      if (!courseId) return;
      setIsLoading(true);
      setError(null);
      try {
        const [courseRes, assignRes, examRes] = await Promise.all([
          coursesApi.getCourseById(courseId),
          assignmentsApi.getAssignments().catch(() => ({ data: [] })),
          examsApi.getExams().catch(() => ({ data: [] })),
        ]);

        if (courseRes.success && courseRes.data) {
          setCourse(courseRes.data);
        }
        if (assignRes.data && Array.isArray(assignRes.data)) {
          setAssignments(assignRes.data.filter((a: Assignment) => a.courseId === courseId));
        }
        if (examRes.data && Array.isArray(examRes.data)) {
          setExams(examRes.data.filter((e: Exam) => e.courseId === courseId));
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load course details');
      } finally {
        setIsLoading(false);
      }
    }

    loadDetails();
  }, [courseId]);

  if (isLoading) return <LoadingView message="Loading course details..." />;
  if (error || !course) return <ErrorState message={error || 'Course not found'} />;

  return (
    <AppScreen scrollable>
      <View style={styles.headerContainer}>
        <View style={[styles.codeBadge, { backgroundColor: colors.primaryLight }]}>
          <ThemedText type="smallBold" style={{ color: colors.primary }}>
            {course.code}
          </ThemedText>
        </View>
        <ThemedText type="title" style={styles.title}>
          {course.title}
        </ThemedText>
      </View>

      <AppCard variant="outlined" style={styles.card}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Course Info
        </ThemedText>
        {course.instructor && (
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
            <ThemedText type="default" themeColor="textSecondary">
              Instructor: Prof. {course.instructor}
            </ThemedText>
          </View>
        )}
        {course.location && (
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
            <ThemedText type="default" themeColor="textSecondary">
              Location: {course.location}
            </ThemedText>
          </View>
        )}
        {course.credits && (
          <View style={styles.infoRow}>
            <Ionicons name="ribbon-outline" size={16} color={colors.textSecondary} />
            <ThemedText type="default" themeColor="textSecondary">
              Credits: {course.credits}
            </ThemedText>
          </View>
        )}
      </AppCard>

      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Related Assignments ({assignments.length})
        </ThemedText>
        {assignments.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            No assignments for this course.
          </ThemedText>
        ) : (
          assignments.map((item) => (
            <AppCard key={item.id} variant="outlined" style={styles.itemCard}>
              <ThemedText type="subtitle">{item.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Due: {new Date(item.dueDate).toLocaleDateString()}
              </ThemedText>
            </AppCard>
          ))
        )}
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Related Exams ({exams.length})
        </ThemedText>
        {exams.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            No scheduled exams for this course.
          </ThemedText>
        ) : (
          exams.map((item) => (
            <AppCard key={item.id} variant="outlined" style={styles.itemCard}>
              <ThemedText type="subtitle">{item.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Date: {new Date(item.examDate).toLocaleDateString()}
              </ThemedText>
            </AppCard>
          ))
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    marginBottom: 16,
  },
  codeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
  },
  card: {
    padding: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  section: {
    marginBottom: 20,
  },
  itemCard: {
    padding: 12,
    marginTop: 8,
  },
});
