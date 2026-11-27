import React from 'react';
import { Link } from 'react-router-dom';
import { User as UserIcon, Mail, Shield, Calendar, Package, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';

export const ProfilePage: React.FC = () => {
  const { user, isAdmin } = useAuth();

  if (!user) return null;

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text)' }}>User Profile</h1>

      <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.5rem' }}>
          <div style={{ width: '4rem', height: '4rem', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
            <UserIcon style={{ width: '2rem', height: '2rem' }} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-text)' }}>{user.name}</h2>
            <div style={{ marginTop: '0.25rem' }}>
              <Badge status={user.role} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.9375rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--color-text-muted)' }}>
            <Mail style={{ width: '1.125rem', height: '1.125rem', color: 'var(--color-primary)' }} />
            <span>Email: <strong style={{ color: 'var(--color-text)' }}>{user.email}</strong></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--color-text-muted)' }}>
            <Shield style={{ width: '1.125rem', height: '1.125rem', color: 'var(--color-secondary)' }} />
            <span>Account Role: <strong style={{ color: 'var(--color-text)' }}>{user.role}</strong></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--color-text-muted)' }}>
            <Calendar style={{ width: '1.125rem', height: '1.125rem', color: 'var(--color-warning)' }} />
            <span>Member Since: <strong style={{ color: 'var(--color-text)' }}>{formatDate(user.createdAt)}</strong></span>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/orders" className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
            <Package style={{ width: '1rem', height: '1rem' }} /> Order History
          </Link>
          {isAdmin && (
            <Link to="/admin" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
              <ShieldAlert style={{ width: '1rem', height: '1rem' }} /> Admin Dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
