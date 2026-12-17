import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, AppInput, ThemedText, LoadingView, EmptyState, ErrorState } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { notesApi, coursesApi } from '@/services/api';
import { Note, Course } from '@/types/models';

export function NotesScreen() {
  const { colors } = useTheme();
  const [notes, setNotes] = useState<Note[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string | undefined>(undefined);

  // Modal State for create / edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [courseId, setCourseId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchNotes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await notesApi.getNotes(selectedCourseFilter);
      if (res.success && Array.isArray(res.data)) {
        setNotes(res.data);
      } else {
        setNotes([]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load study notes');
    } finally {
      setIsLoading(false);
    }
  }, [selectedCourseFilter]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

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

  const handleOpenCreateModal = () => {
    setEditingNoteId(null);
    setTitle('');
    setContent('');
    setCourseId('');
    setModalVisible(true);
  };

  const handleOpenEditModal = (note: Note) => {
    setEditingNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setCourseId(note.courseId || '');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) return;
    setIsSubmitting(true);
    try {
      if (editingNoteId) {
        await notesApi.updateNote(editingNoteId, {
          title: title.trim(),
          content: content.trim(),
          courseId: courseId || undefined,
        });
      } else {
        await notesApi.createNote({
          title: title.trim(),
          content: content.trim(),
          courseId: courseId || undefined,
        });
      }
      setModalVisible(false);
      fetchNotes();
    } catch (err: any) {
      setError(err.message || 'Failed to save note');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notesApi.deleteNote(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete note');
    }
  };

  const getCourseCode = (cId?: string) => {
    if (!cId) return null;
    const course = courses.find((c) => c.id === cId);
    return course ? course.code : null;
  };

  return (
    <AppScreen scrollable={false}>
      <View style={styles.headerRow}>
        <View>
          <ThemedText type="title">Study Notes</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Organize your key concepts and class notes
          </ThemedText>
        </View>
        <AppButton
          title="+ New Note"
          variant="primary"
          size="sm"
          onPress={handleOpenCreateModal}
        />
      </View>

      {isLoading ? (
        <LoadingView message="Loading notes..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchNotes} />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="document-text-outline" size={48} color={colors.primary} />}
          title="No notes created"
          description="Keep track of your study material by creating your first note."
          actionLabel="Create Note"
          onAction={handleOpenCreateModal}
        />
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const courseCode = getCourseCode(item.courseId);
            return (
              <AppCard
                variant="outlined"
                style={styles.noteCard}
                onPress={() => handleOpenEditModal(item)}
              >
                <View style={styles.noteHeader}>
                  <ThemedText type="subtitle" style={styles.noteTitle}>
                    {item.title}
                  </ThemedText>
                  {courseCode && (
                    <View style={[styles.courseBadge, { backgroundColor: colors.primaryLight }]}>
                      <ThemedText type="smallBold" style={{ color: colors.primary }}>
                        {courseCode}
                      </ThemedText>
                    </View>
                  )}
                </View>

                <ThemedText type="default" themeColor="textSecondary" numberOfLines={3} style={styles.noteContent}>
                  {item.content}
                </ThemedText>

                <View style={styles.noteFooter}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </ThemedText>
                  <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </AppCard>
            );
          }}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Note Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <ThemedText type="title" style={styles.modalTitle}>
              {editingNoteId ? 'Edit Note' : 'Create Note'}
            </ThemedText>

            <AppInput
              label="Note Title"
              placeholder="e.g. Chapter 4 Key Formulas"
              value={title}
              onChangeText={setTitle}
            />

            <AppInput
              label="Content"
              placeholder="Type your study notes here..."
              multiline
              numberOfLines={5}
              inputStyle={styles.contentInput}
              value={content}
              onChangeText={setContent}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
              />
              <AppButton
                title="Save Note"
                variant="primary"
                loading={isSubmitting}
                onPress={handleSave}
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
  noteCard: {
    padding: 16,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  noteTitle: {
    flex: 1,
    marginRight: 8,
  },
  courseBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  noteContent: {
    marginBottom: 12,
  },
  noteFooter: {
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
  contentInput: {
    height: 120,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
});
