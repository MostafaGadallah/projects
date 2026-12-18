import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { courseApi } from '../../api/course.api';
import { Course } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../../components/Spinner';
import { FolderPlus, PlusCircle, BookOpen, CheckCircle, FileText } from 'lucide-react';

export const InstructorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    courseApi
      .getCourses({ limit: 100 })
      .then((res) => {
        // Filter courses owned by this instructor
        const myCourses = res.items.filter((c) => c.instructorId === user?.id);
        setCourses(myCourses);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <Spinner label="Loading instructor dashboard..." />;

  const publishedCount = courses.filter((c) => c.isPublished).length;
  const draftCount = courses.length - publishedCount;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Instructor Console</h1>
          <p className="text-muted">Manage your educational courses, lessons, assignments, and student submissions.</p>
        </div>

        <Link to="/instructor/courses/new" className="btn btn-primary">
          <PlusCircle size={18} />
          <span>Create New Course</span>
        </Link>
      </div>

      {/* Metrics Cards */}
      <div className="dashboard-grid">
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'var(--primary-light)', borderRadius: 'var(--radius-md)', color: 'var(--primary-text)' }}>
            <FolderPlus size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Total Courses</span>
            <h2 style={{ fontSize: '1.75rem' }}>{courses.length}</h2>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.15)', borderRadius: 'var(--radius-md)', color: 'var(--accent-emerald)' }}>
            <CheckCircle size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Published Courses</span>
            <h2 style={{ fontSize: '1.75rem' }}>{publishedCount}</h2>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(245, 158, 11, 0.15)', borderRadius: 'var(--radius-md)', color: 'var(--accent-amber)' }}>
            <FileText size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Draft Courses</span>
            <h2 style={{ fontSize: '1.75rem' }}>{draftCount}</h2>
          </div>
        </div>
      </div>

      {/* Recent Courses List */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3>Managed Courses</h3>
        <Link to="/instructor/courses" className="btn btn-secondary btn-sm">
          View All Courses
        </Link>
      </div>

      {courses.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <BookOpen size={48} className="text-muted" style={{ marginBottom: '1rem' }} />
          <h3>You haven't created any courses yet</h3>
          <p className="text-muted" style={{ margin: '0.5rem 0 1.5rem' }}>
            Start building your course content and publish it for students.
          </p>
          <Link to="/instructor/courses/new" className="btn btn-primary">
            Create First Course
          </Link>
        </div>
      ) : (
        <div className="cards-grid">
          {courses.slice(0, 6).map((c) => (
            <div key={c.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span className={`badge ${c.isPublished ? 'badge-success' : 'badge-warning'}`}>
                    {c.isPublished ? 'Published' : 'Draft'}
                  </span>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                    {c._count?.lessons || 0} Lessons
                  </span>
                </div>
                <h4>{c.title}</h4>
                <p className="text-muted" style={{ fontSize: '0.85rem', margin: '0.5rem 0 1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {c.description}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link to={`/instructor/courses/${c.id}/edit`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                  Manage Course
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
