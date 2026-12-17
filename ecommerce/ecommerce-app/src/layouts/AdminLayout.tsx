import React from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, FolderTree, ShoppingBag, ArrowLeft, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMediaQuery } from '../hooks/useMediaQuery';

export const AdminLayout: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const isCompact = useMediaQuery('(max-width: 900px)');

  const navItems = [
    { label: 'Dashboard', path: '/admin', icon: <LayoutDashboard style={{ width: '1.125rem', height: '1.125rem' }} /> },
    { label: 'Products', path: '/admin/products', icon: <Package style={{ width: '1.125rem', height: '1.125rem' }} /> },
    { label: 'Categories', path: '/admin/categories', icon: <FolderTree style={{ width: '1.125rem', height: '1.125rem' }} /> },
    { label: 'Orders', path: '/admin/orders', icon: <ShoppingBag style={{ width: '1.125rem', height: '1.125rem' }} /> },
  ];

  const current = navItems.find((item) => (item.path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(item.path)));

  return (
    <div style={{ display: 'flex', flexDirection: isCompact ? 'column' : 'row', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      {/* Admin Sidebar (desktop) / header (compact) */}
      <aside
        style={
          isCompact
            ? { backgroundColor: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', padding: '0.5rem 0 0' }
            : { width: '260px', flexShrink: 0, backgroundColor: 'var(--color-surface)', borderRight: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', padding: '1.5rem 1rem' }
        }
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            paddingBottom: isCompact ? '0.5rem' : '1.5rem',
            padding: isCompact ? '0 1rem' : 0,
            borderBottom: isCompact ? 'none' : '1px solid var(--color-border)',
            marginBottom: isCompact ? 0 : '1.5rem',
          }}
        >
          <div style={{ width: '2rem', height: '2rem', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Shield style={{ width: '1.125rem', height: '1.125rem', color: '#ffffff' }} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h4 style={{ fontSize: isCompact ? '0.9375rem' : '1rem', fontWeight: 700, color: 'var(--color-text)' }}>Admin Console</h4>
            {!isCompact && <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>ApexStore Platform</span>}
          </div>
          {isCompact && (
            <Link
              to="/"
              style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '0.375rem', height: '36px', padding: '0 0.75rem', fontSize: '0.75rem', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)', borderRadius: '999px', whiteSpace: 'nowrap' }}
            >
              <ArrowLeft style={{ width: '0.875rem', height: '0.875rem' }} /> Store
            </Link>
          )}
        </div>

        <nav
          style={
            isCompact
              ? { display: 'flex', gap: '0.5rem', overflowX: 'auto', padding: '0 1rem 0.5rem', scrollbarWidth: 'none' }
              : { display: 'flex', flexDirection: 'column', gap: '0.375rem', flex: 1 }
          }
        >
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: isCompact ? '0 0.875rem' : '0.75rem 1rem',
                height: isCompact ? '44px' : undefined,
                borderRadius: 'var(--radius-md)',
                fontSize: '0.875rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                color: isActive ? '#ffffff' : 'var(--color-text-muted)',
                backgroundColor: isActive ? 'var(--color-primary)' : 'transparent',
                border: isCompact ? '1px solid var(--color-border)' : 'none',
                transition: 'all var(--transition-fast)',
              })}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {!isCompact && (
          <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
            <Link to="/" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', fontSize: '0.8125rem' }}>
              <ArrowLeft style={{ width: '1rem', height: '1rem' }} /> Back to Store
            </Link>
          </div>
        )}
      </aside>

      {/* Admin Content Area */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflowX: 'hidden' }}>
        <header
          style={{
            backgroundColor: 'var(--color-surface)',
            borderBottom: '1px solid var(--color-border)',
            padding: isCompact ? '0.75rem 1rem' : '1rem 2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <h2 style={{ fontSize: isCompact ? '1rem' : '1.25rem', fontWeight: 700, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isCompact ? current?.label ?? 'Administration' : 'Administration'}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
            {!isCompact && (
              <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</span>
            )}
            <span className="badge badge-admin">ADMIN</span>
          </div>
        </header>

        <main style={{ flex: 1, minWidth: 0, padding: isCompact ? '1rem' : '2rem' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};
