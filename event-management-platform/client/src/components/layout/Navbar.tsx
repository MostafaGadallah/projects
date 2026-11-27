import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Calendar,
  Ticket,
  QrCode,
  PlusCircle,
  LayoutDashboard,
  LogOut,
  User as UserIcon,
  Menu,
  X,
  Shield,
  Tag,
} from 'lucide-react';
import { Badge } from '../common/Badge';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout, isOrganizer, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  const navLinkClass = (path: string) =>
    `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold transition-colors ${
      isActive(path)
        ? 'bg-indigo-50 text-indigo-600 font-bold'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header
      style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}
    >
      <div className="container flex items-center justify-between" style={{ height: '4rem' }}>
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 font-extrabold text-xl text-indigo-600">
          <div
            style={{
              padding: '0.5rem',
              backgroundColor: '#4f46e5',
              borderRadius: '0.5rem',
              color: '#ffffff',
              display: 'flex',
            }}
          >
            <Calendar size={20} />
          </div>
          <span style={{ color: '#0f172a', letterSpacing: '-0.5px' }}>
            Event<span style={{ color: '#4f46e5' }}>Sync</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          <Link to="/" className={navLinkClass('/')}>
            <Calendar size={18} />
            Explore Events
          </Link>

          {isAuthenticated && (
            <>
              {!isOrganizer && !isAdmin && (
                <>
                  <Link to="/my-registrations" className={navLinkClass('/my-registrations')}>
                    <Calendar size={18} />
                    My Registrations
                  </Link>
                  <Link to="/my-tickets" className={navLinkClass('/my-tickets')}>
                    <Ticket size={18} />
                    My Tickets
                  </Link>
                </>
              )}

              {(isOrganizer || isAdmin) && (
                <>
                  <Link to="/organizer" className={navLinkClass('/organizer')}>
                    <LayoutDashboard size={18} />
                    Dashboard
                  </Link>
                  <Link to="/organizer/events" className={navLinkClass('/organizer/events')}>
                    <Calendar size={18} />
                    My Events
                  </Link>
                  <Link to="/organizer/scanner" className={navLinkClass('/organizer/scanner')}>
                    <QrCode size={18} />
                    Check-In Scanner
                  </Link>
                  <Link to="/organizer/events/new" className="btn btn-primary btn-sm ml-2">
                    <PlusCircle size={16} />
                    Create Event
                  </Link>
                </>
              )}

              {isAdmin && (
                <Link to="/admin" className={navLinkClass('/admin')}>
                  <Shield size={18} />
                  Admin Panel
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Auth / Profile Area */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="flex flex-col text-right">
                <span className="text-sm font-bold text-slate-800">{user?.name}</span>
                <Badge variant={user?.role === 'ADMIN' ? 'danger' : user?.role === 'ORGANIZER' ? 'purple' : 'info'}>
                  {user?.role}
                </Badge>
              </div>
              <button
                onClick={handleLogout}
                className="btn btn-secondary btn-sm text-slate-600"
                title="Log out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn btn-secondary btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          className="md:hidden p-2 text-slate-600"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white p-4 flex flex-col gap-3">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className={navLinkClass('/')}>
            Explore Events
          </Link>
          {isAuthenticated ? (
            <>
              {!isOrganizer && !isAdmin && (
                <>
                  <Link to="/my-registrations" onClick={() => setMobileMenuOpen(false)} className={navLinkClass('/my-registrations')}>
                    My Registrations
                  </Link>
                  <Link to="/my-tickets" onClick={() => setMobileMenuOpen(false)} className={navLinkClass('/my-tickets')}>
                    My Tickets
                  </Link>
                </>
              )}
              {(isOrganizer || isAdmin) && (
                <>
                  <Link to="/organizer" onClick={() => setMobileMenuOpen(false)} className={navLinkClass('/organizer')}>
                    Dashboard
                  </Link>
                  <Link to="/organizer/events" onClick={() => setMobileMenuOpen(false)} className={navLinkClass('/organizer/events')}>
                    My Events
                  </Link>
                  <Link to="/organizer/scanner" onClick={() => setMobileMenuOpen(false)} className={navLinkClass('/organizer/scanner')}>
                    Check-In Scanner
                  </Link>
                </>
              )}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-sm font-semibold">{user?.name} ({user?.role})</span>
                <button onClick={handleLogout} className="btn btn-secondary btn-sm">
                  <LogOut size={16} /> Log out
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn btn-secondary w-full text-center">
                Log in
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn btn-primary w-full text-center">
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
