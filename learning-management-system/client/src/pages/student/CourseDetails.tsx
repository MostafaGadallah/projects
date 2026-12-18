import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { courseApi } from '../../api/course.api';
import { enrollmentApi } from '../../api/enrollment.api';
import { Course } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import { BookOpen, User as UserIcon, CheckCircle, ArrowRight } from 'lucide-react';

export const CourseDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    if (!id) return;
    courseApi
      .getCourseById(id)
      .then(setCourse)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!id) return;
    setEnrolling(true);
    try {
      await enrollmentApi.enroll(id);
      navigate(`/student/courses/${id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) return <Spinner label="Loading course details..." />;
  if (error || !course) return <Alert type="error" message={error || 'Course not found'} />;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div className="glass-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <span className="badge badge-primary">{course.category?.name || 'Category'}</span>
          <span className="badge badge-secondary">{course.lessons?.length || 0} Lessons</span>
        </div>

        <h1 style={{ marginBottom: '1rem' }}>{course.title}</h1>
        <p className="text-muted" style={{ fontSize: '1.05rem', lineHeight: '1.7', marginBottom: '1.5rem' }}>
          {course.description}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ padding: '0.6rem', background: 'var(--bg-input)', borderRadius: 'var(--radius-full)', color: 'var(--primary-text)' }}>
              <UserIcon size={20} />
            </div>
            <div>
              <span className="text-muted" style={{ fontSize: '0.8rem', display: 'block' }}>Taught by</span>
              <strong style={{ fontSize: '0.95rem' }}>{course.instructor?.name || 'Lead Instructor'}</strong>
            </div>
          </div>

          {user?.role === 'STUDENT' ? (
            <button onClick={handleEnroll} className="btn btn-primary" disabled={enrolling}>
              <span>{enrolling ? 'Enrolling...' : 'Enroll in Course'}</span>
              <ArrowRight size={18} />
            </button>
          ) : !user ? (
            <button onClick={() => navigate('/login')} className="btn btn-primary">
              Log in to Enroll
            </button>
          ) : null}
        </div>
      </div>

      {/* Course Curriculum Preview */}
      <h3 style={{ marginBottom: '1rem' }}>Course Curriculum</h3>
      <div className="glass-card">
        {course.lessons && course.lessons.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {course.lessons.map((lesson, idx) => (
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
                <div style={{ fontWeight: 700, color: 'var(--primary-text)', minWidth: '24px' }}>
                  {idx + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '1rem' }}>{lesson.title}</h4>
                </div>
                <BookOpen size={18} className="text-muted" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted">No lessons have been added to this course yet.</p>
        )}
      </div>
    </div>
  );
};
