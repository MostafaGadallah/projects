import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin.api';
import { PlatformStats } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { Users, BookOpen, Layers, CheckCircle, Award, Shield } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getStats()
      .then(setStats)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Fetching platform metrics..." />;
  if (error || !stats) return <Alert type="error" message={error || 'Failed to load platform statistics'} />;

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1>Administrative Platform Overview</h1>
        <p className="text-muted">Real-time platform metrics, user accounts, and category resources.</p>
      </div>

      <div className="dashboard-grid">
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'var(--primary-light)', borderRadius: 'var(--radius-md)', color: 'var(--primary-text)' }}>
            <Users size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Total Registered Users</span>
            <h2 style={{ fontSize: '1.75rem' }}>{stats.totalUsers}</h2>
            <span className="text-dark" style={{ fontSize: '0.8rem' }}>
              {stats.totalStudents} Students | {stats.totalInstructors} Instructors
            </span>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(6, 182, 212, 0.15)', borderRadius: 'var(--radius-md)', color: 'var(--accent-cyan)' }}>
            <BookOpen size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Platform Courses</span>
            <h2 style={{ fontSize: '1.75rem' }}>{stats.totalCourses}</h2>
            <span className="text-dark" style={{ fontSize: '0.8rem' }}>
              {stats.publishedCourses} Published
            </span>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.15)', borderRadius: 'var(--radius-md)', color: 'var(--accent-emerald)' }}>
            <Award size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Total Enrollments</span>
            <h2 style={{ fontSize: '1.75rem' }}>{stats.totalEnrollments}</h2>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(245, 158, 11, 0.15)', borderRadius: 'var(--radius-md)', color: 'var(--accent-amber)' }}>
            <Layers size={28} />
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>Course Categories</span>
            <h2 style={{ fontSize: '1.75rem' }}>{stats.totalCategories}</h2>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <Link to="/admin/categories" className="btn btn-primary">
          <Layers size={18} />
          <span>Manage Categories</span>
        </Link>
        <Link to="/admin/users" className="btn btn-secondary">
          <Users size={18} />
          <span>Manage User Accounts</span>
        </Link>
      </div>
    </div>
  );
};
