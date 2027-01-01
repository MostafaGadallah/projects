import React, { useEffect, useState } from 'react';
import { lessonApi } from '../../api/lesson.api';
import { Lesson } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PlusCircle, Edit, Trash2, X } from 'lucide-react';

export const LessonManager: React.FC<{ courseId: string }> = ({ courseId }) => {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [order, setOrder] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  const [deleteLessonId, setDeleteLessonId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchLessons = async () => {
    setLoading(true);
    try {
      const data = await lessonApi.getLessonsForCourse(courseId);
      setLessons(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load lessons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLessons();
  }, [courseId]);

  const handleOpenAddModal = () => {
    setEditingLesson(null);
    setTitle('');
    setContent('');
    setOrder(lessons.length + 1);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setTitle(lesson.title);
    setContent(lesson.content);
    setOrder(lesson.order);
    setIsModalOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingLesson) {
        const updated = await lessonApi.updateLesson(editingLesson.id, { title, content, order });
        setLessons((prev) => prev.map((l) => (l.id === editingLesson.id ? updated : l)));
      } else {
        const created = await lessonApi.createLesson(courseId, { title, content, order });
        setLessons((prev) => [...prev, created].sort((a, b) => a.order - b.order));
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save lesson');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteLessonId) return;
    setIsDeleting(true);
    try {
      await lessonApi.deleteLesson(deleteLessonId);
      setLessons((prev) => prev.filter((l) => l.id !== deleteLessonId));
      setDeleteLessonId(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete lesson');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <Spinner label="Loading lessons..." />;

  return (
    <div className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h3>Course Lessons</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>Organize lessons in deterministic sequential order.</p>
        </div>

        <button onClick={handleOpenAddModal} className="btn btn-primary btn-sm">
          <PlusCircle size={16} />
          <span>Add Lesson</span>
        </button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {lessons.length === 0 ? (
          <p className="text-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
            No lessons created yet. Click "Add Lesson" to build your course content.
          </p>
        ) : (
          lessons.map((lesson, idx) => (
            <div
              key={lesson.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                background: 'var(--bg-input)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--primary-text)', minWidth: '24px' }}>{idx + 1}</div>
              <div style={{ flex: 1 }}>
                <h4 style={{ fontSize: '1rem' }}>{lesson.title}</h4>
                <p className="text-muted" style={{ fontSize: '0.8rem', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {lesson.content}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={() => handleOpenEditModal(lesson)} className="btn btn-secondary btn-sm">
                  <Edit size={14} />
                </button>
                <button onClick={() => setDeleteLessonId(lesson.id)} className="btn btn-danger btn-sm">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Lesson Modal */}
      {isModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3>{editingLesson ? 'Edit Lesson' : 'Add New Lesson'}</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveLesson}>
              <div className="form-group">
                <label htmlFor="lessonmanager-lesson-title" className="form-label">Lesson Title</label>
                <input id="lessonmanager-lesson-title"
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. 1. Introduction to Express Middleware"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="lessonmanager-sequence-order" className="form-label">Sequence Order</label>
                <input id="lessonmanager-sequence-order"
                  type="number"
                  className="form-input"
                  required
                  min={1}
                  value={order}
                  onChange={(e) => setOrder(parseInt(e.target.value, 10))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="lessonmanager-lesson-content" className="form-label">Lesson Content</label>
                <textarea id="lessonmanager-lesson-content"
                  className="form-textarea"
                  required
                  placeholder="Write the detailed lesson text content..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Lesson'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteLessonId}
        title="Delete Lesson"
        message="Are you sure you want to delete this lesson? Student lesson progress will be removed."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteLessonId(null)}
        isLoading={isDeleting}
      />
    </div>
  );
};
