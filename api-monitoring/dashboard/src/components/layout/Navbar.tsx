import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface NavbarProps {
  onRefresh?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onRefresh }) => {
  const location = useLocation();

  const navItems = [
    { label: 'Dashboard', path: '/' },
    { label: 'Endpoints', path: '/endpoints' },
    { label: 'Alerts', path: '/alerts' },
  ];

  return (
    <header
      className="app-navbar"
      style={{
        background: 'rgba(15, 23, 42, 0.9)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--bg-card-border)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        padding: '0 32px',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div className="nav-left" style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              background: 'linear-gradient(135deg, var(--primary), var(--accent-purple))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.2rem',
              fontWeight: 800,
              boxShadow: '0 4px 12px var(--primary-glow)',
            }}
          >
            📡
          </div>
          <span className="nav-brand-text" style={{ fontSize: '1.15rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Pulse<span style={{ color: 'var(--primary-text)' }}>Monitor</span>
          </span>
        </Link>

        <nav className="app-nav" style={{ display: 'flex', gap: '8px' }}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                style={{
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.875rem',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? 'var(--text-main)' : 'var(--text-muted)',
                  background: isActive ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                  transition: 'var(--transition)',
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {onRefresh && (
          <button className="btn btn-secondary btn-sm" onClick={onRefresh}>
            🔄 Refresh
          </button>
        )}
      </div>
    </header>
  );
};
