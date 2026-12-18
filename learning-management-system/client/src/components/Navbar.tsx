import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BookOpen, LogOut, User as UserIcon, Shield } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadgeClass = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'badge-danger';
      case 'INSTRUCTOR':
        return 'badge-warning';
      default:
        return 'badge-primary';
    }
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <BookOpen size={28} className="text-accent" />
        <span>LMS Platform</span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {user ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserIcon size={18} className="text-muted" />
              <span className="navbar-user-name" style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user.name}</span>
              <span className={`badge ${getRoleBadgeClass(user.role)}`}>{user.role}</span>
            </div>

            <button onClick={handleLogout} className="btn btn-secondary btn-sm" title="Log Out">
              <LogOut size={16} />
              <span className="btn-label">Log Out</span>
            </button>
          </>
        ) : (
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link to="/login" className="btn btn-secondary btn-sm">
              Log In
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Register
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};
