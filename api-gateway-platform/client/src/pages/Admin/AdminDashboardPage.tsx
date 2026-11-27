import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { User, ApiProject, GlobalAdminAnalytics } from '../../types';
import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import { Users, FolderGit2, Activity, Zap, AlertTriangle, ShieldAlert, Ban, CheckCircle } from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<ApiProject[]>([]);
  const [analytics, setAnalytics] = useState<GlobalAdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const usersRes = await adminApi.getUsers();
      setUsers(usersRes.data?.users || []);

      const projRes = await adminApi.getProjects();
      setProjects(projRes.data?.projects || []);

      const analyticsRes = await adminApi.getGlobalAnalytics();
      setAnalytics(analyticsRes.data || null);
    } catch (err) {
      console.error('Failed to load admin data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleUserStatus = async (userId: string, currentStatus: 'ACTIVE' | 'SUSPENDED') => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (!window.confirm(`Are you sure you want to change user status to ${newStatus}?`)) return;

    try {
      await adminApi.updateUserStatus(userId, newStatus);
      fetchAdminData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update user status');
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading admin portal...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShieldAlert size={24} style={{ color: 'var(--warning)' }} />
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Administrative Control Portal
          </h1>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          System-wide user account management, multi-tenant project oversight, and global gateway metrics
        </p>
      </div>

      {/* Global Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <StatCard title="Total Users" value={users.length} icon={Users} variant="purple" />
        <StatCard title="System Projects" value={projects.length} icon={FolderGit2} variant="blue" />
        <StatCard title="Global Traffic" value={(analytics?.totalRequests || 0).toLocaleString()} icon={Activity} variant="emerald" />
        <StatCard title="Global Error Reqs" value={analytics?.errorRequests || 0} icon={AlertTriangle} variant="rose" />
        <StatCard title="Rate-Limited Reqs" value={analytics?.rateLimitedRequests || 0} icon={AlertTriangle} variant="amber" />
      </div>

      {/* Users Management */}
      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
          User Accounts Management ({users.length})
        </h3>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>User Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Projects Count</th>
                <th>Joined Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.name}</td>
                  <td className="code-font" style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td>
                    <Badge status={u.role} label={u.role} />
                  </td>
                  <td>
                    <Badge status={u.status} label={u.status} />
                  </td>
                  <td style={{ fontWeight: 600 }}>{u._count?.projects || 0}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>
                    {u.role !== 'ADMIN' && (
                      <button
                        onClick={() => handleToggleUserStatus(u.id, u.status)}
                        className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-danger' : 'btn-secondary'}`}
                      >
                        {u.status === 'ACTIVE' ? <Ban size={14} /> : <CheckCircle size={14} />}
                        {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* All Projects System Oversight */}
      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
          System Projects Overview ({projects.length})
        </h3>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project Name</th>
                <th>Owner Email</th>
                <th>Status</th>
                <th>API Keys Count</th>
                <th>Logs Count</th>
                <th>Created Date</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td className="code-font" style={{ color: 'var(--text-secondary)' }}>{p.owner?.email || p.ownerId}</td>
                  <td>
                    <Badge status={p.status} label={p.status} />
                  </td>
                  <td style={{ fontWeight: 600 }}>{p._count?.apiKeys || 0}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{p._count?.requestLogs || 0}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{new Date(p.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
