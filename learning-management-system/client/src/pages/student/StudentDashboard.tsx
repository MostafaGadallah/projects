import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { enrollmentApi } from '../../api/enrollment.api';
import { progressApi } from '../../api/progress.api';
import { Enrollment } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { BookOpen, Compass, Award, ArrowRight } from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [completedLessons, setCompletedLessons] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEnrollments = async () => {
      try {
        const data = await enrollmentApi.getMyEnrollments();
        setEnrollments(data);
        // The completed-lesson count is the sum of each enrolled course's progress.
        const results = await Promise.all(
          data.map((e) => progressApi.getCourseProgress(e.courseId).catch(() => null))
        );
        setCompletedLessons(
          results.reduce((sum, r) => sum + (r ? r.completedLessonsCount : 0), 0)
        );
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load enrollments');
      } finally {
        setLoading(false);
      }
    };

    fetchEnrollments();
  }, []);

  if (loading) return <Spinner label="Loading student dashboard..." />;

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1>Student Dashboard</h1>
        <p className="text-muted">Track your course progress, continue learning, and discover new skills.</p>
      </div>

      {error && <Alert type="error" message={error} />}

      {/* Overview Stat Cards */}
      <div className="dashboard-grid">
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'var(--primary-light)', borderRadius: 'var(--radius-md)', color: 'var(--primary-text)' }}>
            <BookOpen size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Enrolled Courses</span>
            <h2 style={{ fontSize: '1.75rem' }}>{enrollments.length}</h2>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.15)', borderRadius: 'var(--radius-md)', color: 'var(--accent-emerald)' }}>
            <Award size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Completed Lessons</span>
            <h2 style={{ fontSize: '1.75rem' }}>{completedLessons ?? '-'}</h2>
          </div>
        </div>
      </div>

      {/* Enrolled Courses Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3>My Enrolled Courses</h3>
        <Link to="/courses" className="btn btn-secondary btn-sm">
          <Compass size={16} />
          <span>Browse Catalog</span>
        </Link>
      </div>

      {enrollments.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <BookOpen size={48} className="text-muted" style={{ marginBottom: '1rem' }} />
          <h3>You aren't enrolled in any courses yet</h3>
          <p className="text-muted" style={{ margin: '0.5rem 0 1.5rem' }}>
            Explore our course catalog and start learning today.
          </p>
          <Link to="/courses" className="btn btn-primary">
            Explore Courses
          </Link>
        </div>
      ) : (
        <div className="cards-grid">
          {enrollments.map((item) => {
            const course = item.course;
            if (!course) return null;
            return (
              <div key={item.id} className="glass-card interactive" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <span className="badge badge-primary">{course.category?.name || 'General'}</span>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {course._count?.lessons || 0} Lessons
                    </span>
                  </div>
                  <h4 style={{ marginBottom: '0.5rem' }}>{course.title}</h4>
                  <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {course.description}
                  </p>
                </div>

                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    Instructor: {course.instructor?.name || 'Instructor'}
                  </div>
                  <Link to={`/student/courses/${course.id}`} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                    <span>Continue Learning</span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
