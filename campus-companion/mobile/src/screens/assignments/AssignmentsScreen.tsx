import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, AppInput, ThemedText, LoadingView, EmptyState, ErrorState } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { assignmentsApi, coursesApi } from '@/services/api';
import { Assignment, Course } from '@/types/models';

export function AssignmentsScreen() {
  const { colors } = useTheme();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State for create assignment
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchAssignments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await assignmentsApi.getAssignments();
      if (res.success && Array.isArray(res.data)) {
        setAssignments(res.data);
      } else {
        setAssignments([]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load assignments');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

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

  const handleCreateAssignment = async () => {
    if (!title.trim() || !selectedCourseId) return;
    setIsSubmitting(true);
    try {
      await assignmentsApi.createAssignment({
        title: title.trim(),
        description: description.trim() || undefined,
        courseId: selectedCourseId,
        dueDate: dueDate || new Date(Date.now() + 86400000 * 3).toISOString(),
        priority,
      });
      setTitle('');
      setDescription('');
      setModalVisible(false);
      fetchAssignments();
    } catch (err: any) {
      setError(err.message || 'Failed to create assignment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleCompletion = async (item: Assignment) => {
    try {
      const updated = await assignmentsApi.updateAssignment(item.id, {
        isCompleted: !item.isCompleted,
      });
      setAssignments((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, isCompleted: !a.isCompleted } : a))
      );
    } catch (err: any) {
      setError(err.message || 'Failed to update assignment status');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await assignmentsApi.deleteAssignment(id);
      setAssignments((prev) => prev.filter((a) => a.id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete assignment');
    }
  };

  const getCourseCode = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    return course ? course.code : 'Course';
  };

  const sortedAssignments = [...assignments].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  return (
    <AppScreen scrollable={false}>
      <View style={styles.headerRow}>
        <View>
          <ThemedText type="title">Assignments</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Track coursework, deadlines, and priorities
          </ThemedText>
        </View>
        <AppButton
          title="+ Add Task"
          variant="primary"
          size="sm"
          onPress={() => setModalVisible(true)}
        />
      </View>

      {isLoading ? (
        <LoadingView message="Loading assignments..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAssignments} />
      ) : sortedAssignments.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="clipboard-outline" size={48} color={colors.primary} />}
          title="No Assignments"
          description="You have no active assignments right now."
          actionLabel="Add Assignment"
          onAction={() => setModalVisible(true)}
        />
      ) : (
        <FlatList
          data={sortedAssignments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AppCard
              variant="outlined"
              style={[styles.card, item.isCompleted && styles.completedCard]}
            >
              <View style={styles.cardHeader}>
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => handleToggleCompletion(item)}
                >
                  <Ionicons
                    name={item.isCompleted ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={item.isCompleted ? colors.success : colors.primary}
                  />
                  <ThemedText
                    type="subtitle"
                    style={[styles.titleText, item.isCompleted && styles.strikethrough]}
                  >
                    {item.title}
                  </ThemedText>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                </TouchableOpacity>
              </View>

              {item.description && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.desc}>
                  {item.description}
                </ThemedText>
              )}

              <View style={styles.cardFooter}>
                <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
                  <ThemedText type="smallBold" style={{ color: colors.primary }}>
                    {getCourseCode(item.courseId)}
                  </ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  Due: {new Date(item.dueDate).toLocaleDateString()}
                </ThemedText>
              </View>
            </AppCard>
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Add Assignment Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              Add Assignment
            </ThemedText>

            <AppInput
              label="Assignment Title"
              placeholder="e.g. Lab Report 2"
              value={title}
              onChangeText={setTitle}
            />

            <AppInput
              label="Description (Optional)"
              placeholder="e.g. Complete problems 1-5"
              value={description}
              onChangeText={setDescription}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
              />
              <AppButton
                title="Save Assignment"
                variant="primary"
                loading={isSubmitting}
                onPress={handleCreateAssignment}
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
  completedCard: {
    opacity: 0.6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minHeight: 44,
  },
  titleText: {
    flex: 1,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  desc: {
    marginBottom: 10,
    marginLeft: 32,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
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
