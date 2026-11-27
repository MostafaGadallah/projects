import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { courseApi } from '../../api/course.api';
import { Course } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PlusCircle, Edit, Trash2, Globe, EyeOff } from 'lucide-react';

export const InstructorCourses: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deleteCourseId, setDeleteCourseId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const res = await courseApi.getCourses({ limit: 100 });
      const myCourses = res.items.filter((c) => c.instructorId === user?.id);
      setCourses(myCourses);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [user]);

  const handleTogglePublish = async (course: Course) => {
    try {
      const updated = await courseApi.togglePublishStatus(course.id, !course.isPublished);
      setCourses((prev) => prev.map((c) => (c.id === course.id ? updated : c)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to toggle publication status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteCourseId) return;
    setIsDeleting(true);
    try {
      await courseApi.deleteCourse(deleteCourseId);
      setCourses((prev) => prev.filter((c) => c.id !== deleteCourseId));
      setDeleteCourseId(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete course');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <Spinner label="Loading instructor courses..." />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>My Courses</h1>
          <p className="text-muted">Create, edit, and publish your educational courses.</p>
        </div>

        <Link to="/instructor/courses/new" className="btn btn-primary">
          <PlusCircle size={18} />
          <span>New Course</span>
        </Link>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Course Title</th>
              <th>Category</th>
              <th>Status</th>
              <th>Lessons</th>
              <th>Enrollments</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }} className="text-muted">
                  No courses created yet. Click "New Course" to build one.
                </td>
              </tr>
            ) : (
              courses.map((course) => (
                <tr key={course.id}>
                  <td>
                    <strong style={{ fontSize: '0.95rem' }}>{course.title}</strong>
                  </td>
                  <td>
                    <span className="badge badge-secondary">{course.category?.name || 'Category'}</span>
                  </td>
                  <td>
                    <button
                      onClick={() => handleTogglePublish(course)}
                      className={`btn btn-sm ${course.isPublished ? 'btn-secondary' : 'btn-primary'}`}
                      style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                      title="Toggle Publication State"
                    >
                      {course.isPublished ? <Globe size={14} /> : <EyeOff size={14} />}
                      <span>{course.isPublished ? 'Published' : 'Draft'}</span>
                    </button>
                  </td>
                  <td>{course._count?.lessons || 0}</td>
                  <td>{course._count?.enrollments || 0}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <Link to={`/instructor/courses/${course.id}/edit`} className="btn btn-secondary btn-sm">
                        <Edit size={14} />
                        <span>Manage</span>
                      </Link>
                      <button
                        onClick={() => setDeleteCourseId(course.id)}
                        className="btn btn-danger btn-sm"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        isOpen={!!deleteCourseId}
        title="Delete Course"
        message="Are you sure you want to permanently delete this course? All associated lessons, assignments, and quizzes will be deleted."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteCourseId(null)}
        isLoading={isDeleting}
      />
    </div>
  );
};
