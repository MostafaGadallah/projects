import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Package, FolderTree, ShoppingBag, ArrowLeft, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AdminLayout: React.FC = () => {
  const { user } = useAuth();

  const navItems = [
    { label: 'Dashboard', path: '/admin', icon: <LayoutDashboard style={{ width: '1.125rem', height: '1.125rem' }} /> },
    { label: 'Products', path: '/admin/products', icon: <Package style={{ width: '1.125rem', height: '1.125rem' }} /> },
    { label: 'Categories', path: '/admin/categories', icon: <FolderTree style={{ width: '1.125rem', height: '1.125rem' }} /> },
    { label: 'Orders', path: '/admin/orders', icon: <ShoppingBag style={{ width: '1.125rem', height: '1.125rem' }} /> },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      {/* Admin Sidebar */}
      <aside style={{ width: '260px', backgroundColor: 'var(--color-surface)', borderRight: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', padding: '1.5rem 1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', marginBottom: '1.5rem' }}>
          <div style={{ width: '2rem', height: '2rem', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield style={{ width: '1.125rem', height: '1.125rem', color: '#ffffff' }} />
          </div>
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text)' }}>Admin Console</h4>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>ApexStore Platform</span>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', flex: 1 }}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: isActive ? '#ffffff' : 'var(--color-text-muted)',
                backgroundColor: isActive ? 'var(--color-primary)' : 'transparent',
                transition: 'all var(--transition-fast)',
              })}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
          <Link to="/" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', fontSize: '0.8125rem' }}>
            <ArrowLeft style={{ width: '1rem', height: '1rem' }} /> Back to Store
          </Link>
        </div>
      </aside>

      {/* Admin Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowX: 'hidden' }}>
        <header style={{ backgroundColor: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', padding: '1rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>Administration</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{user?.email}</span>
            <span className="badge badge-admin">ADMIN</span>
          </div>
        </header>

        <main style={{ flex: 1, padding: '2rem' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};
