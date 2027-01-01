import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { courseApi } from '../../api/course.api';
import { categoryApi } from '../../api/category.api';
import { Category, Course } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { Save, ArrowLeft, BookOpen, FileText, HelpCircle } from 'lucide-react';
import { LessonManager } from './LessonManager';
import { AssignmentManager } from './AssignmentManager';
import { QuizManager } from './QuizManager';

const courseSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(150),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  categoryId: z.string().uuid('Please select a valid category'),
  isPublished: z.boolean().optional(),
});

type CourseFormData = z.infer<typeof courseSchema>;

export const CourseForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<'details' | 'lessons' | 'assignments' | 'quizzes'>('details');
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      isPublished: false,
    },
  });

  useEffect(() => {
    categoryApi.getAll().then(setCategories).catch(console.error);

    if (id) {
      courseApi
        .getCourseById(id)
        .then((course) => {
          reset({
            title: course.title,
            description: course.description,
            categoryId: course.categoryId,
            isPublished: course.isPublished,
          });
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [id, reset]);

  const onSubmit = async (data: CourseFormData) => {
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      if (isEditMode && id) {
        await courseApi.updateCourse(id, {
          title: data.title ?? '',
          description: data.description ?? '',
          categoryId: data.categoryId ?? '',
          isPublished: data.isPublished,
        });
        setSuccess('Course updated successfully!');
      } else {
        const created = await courseApi.createCourse({
          title: data.title ?? '',
          description: data.description ?? '',
          categoryId: data.categoryId ?? '',
          isPublished: data.isPublished,
        });
        setSuccess('Course created successfully!');
        navigate(`/instructor/courses/${created.id}/edit`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading course editor..." />;

  return (
    <div style={{ maxWidth: '950px', margin: '0 auto' }}>
      <button onClick={() => navigate('/instructor/courses')} className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem' }}>
        <ArrowLeft size={16} />
        <span>Back to My Courses</span>
      </button>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{isEditMode ? 'Manage Course & Curriculum' : 'Create New Course'}</h2>
      </div>

      {/* Editor Sub-Navigation Tabs */}
      {isEditMode && (
        <div className="glass-card" style={{ padding: '0.5rem', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setActiveTab('details')}
            className={`btn btn-sm ${activeTab === 'details' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
          >
            Course Details
          </button>
          <button
            onClick={() => setActiveTab('lessons')}
            className={`btn btn-sm ${activeTab === 'lessons' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
          >
            <BookOpen size={14} />
            <span>Lessons</span>
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`btn btn-sm ${activeTab === 'assignments' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
          >
            <FileText size={14} />
            <span>Assignments</span>
          </button>
          <button
            onClick={() => setActiveTab('quizzes')}
            className={`btn btn-sm ${activeTab === 'quizzes' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
          >
            <HelpCircle size={14} />
            <span>Quizzes</span>
          </button>
        </div>
      )}

      {activeTab === 'details' && (
        <div className="glass-card">
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="form-group">
              <label htmlFor="courseform-title" className="form-label">Course Title</label>
              <input id="courseform-title"
                type="text"
                className="form-input"
                placeholder="e.g. Masterclass in Full-Stack Backend Architecture"
                {...register('title')}
              />
              {errors.title && <span className="form-error">{errors.title.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="courseform-categoryId" className="form-label">Category</label>
              <select id="courseform-categoryId" className="form-select" {...register('categoryId')}>
                <option value="">Select a category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && <span className="form-error">{errors.categoryId.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="courseform-description" className="form-label">Description</label>
              <texta id="courseform-description"rea
                className="form-textarea"
                placeholder="Detailed explanation of learning objectives, prerequisites, and course curriculum..."
                {...register('description')}
              />
              {errors.description && <span className="form-error">{errors.description.message}</span>}
            </div>

            <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.75rem', margin: '1rem 0' }}>
              <input type="checkbox" id="isPublished" {...register('isPublished')} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
              <label htmlFor="isPublished" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
                Publish Course (Make visible in student course catalog)
              </label>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Save size={18} />
              <span>{submitting ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create Course'}</span>
            </button>
          </form>
        </div>
      )}

      {isEditMode && id && activeTab === 'lessons' && <LessonManager courseId={id} />}
      {isEditMode && id && activeTab === 'assignments' && <AssignmentManager courseId={id} />}
      {isEditMode && id && activeTab === 'quizzes' && <QuizManager courseId={id} />}
    </div>
  );
};
