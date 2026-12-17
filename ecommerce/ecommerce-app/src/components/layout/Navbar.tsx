import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  User as UserIcon,
  LogOut,
  ShieldAlert,
  Package,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.75rem',
  minHeight: '52px',
  padding: '0 0.25rem',
  fontSize: '1rem',
  fontWeight: 600,
  color: 'var(--color-text)',
  borderBottom: '1px solid var(--color-border)',
};

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const isCompact = useMediaQuery('(max-width: 900px)');
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const cartLink = (
    <Link
      to="/cart"
      aria-label={`Cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '44px',
        height: '44px',
        borderRadius: 'var(--radius-md)',
        color: 'var(--color-text)',
        flexShrink: 0,
      }}
    >
      <ShoppingCart style={{ width: '1.375rem', height: '1.375rem' }} />
      {itemCount > 0 && (
        <span
          style={{
            position: 'absolute',
            top: '2px',
            right: '2px',
            backgroundColor: 'var(--color-primary)',
            color: '#ffffff',
            fontSize: '0.6875rem',
            fontWeight: 700,
            minWidth: '1.125rem',
            height: '1.125rem',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 0.25rem',
          }}
        >
          {itemCount}
        </span>
      )}
    </Link>
  );

  return (
    <header
      style={{
        backgroundColor: 'var(--color-surface)',
        borderBottom: '1px solid var(--color-border)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: isCompact ? '0.5rem 1rem' : '0.875rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: isCompact ? '0.5rem' : '1.5rem',
        }}
      >
        {/* Brand Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', textDecoration: 'none', flexShrink: 0 }}>
          <div
            style={{
              width: isCompact ? '2rem' : '2.375rem',
              height: isCompact ? '2rem' : '2.375rem',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShoppingBag style={{ width: '1.25rem', height: '1.25rem', color: '#ffffff' }} />
          </div>
          <span
            style={{
              fontSize: isCompact ? '1.0625rem' : '1.25rem',
              fontWeight: 800,
              letterSpacing: '-0.025em',
              color: 'var(--color-text)',
              whiteSpace: 'nowrap',
            }}
          >
            APEX<span style={{ color: 'var(--color-primary)' }}>STORE</span>
          </span>
        </Link>

        {/* Global Search Bar (desktop only; the compact header keeps it on its own row) */}
        {!isCompact && (
          <form onSubmit={handleSearchSubmit} style={{ flex: 1, maxWidth: '480px', display: 'flex', alignItems: 'center', position: 'relative' }}>
            <input
              type="text"
              placeholder="Search products, categories, tech..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field"
              style={{ paddingLeft: '2.5rem', height: '2.5rem', fontSize: '0.875rem' }}
            />
            <Search style={{ position: 'absolute', left: '0.875rem', width: '1rem', height: '1rem', color: 'var(--color-text-dim)' }} />
          </form>
        )}

        {isCompact ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            {cartLink}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-sheet"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '44px',
                height: '44px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                background: 'transparent',
                color: 'var(--color-text)',
                cursor: 'pointer',
              }}
            >
              {menuOpen ? <X style={{ width: '1.25rem', height: '1.25rem' }} /> : <Menu style={{ width: '1.25rem', height: '1.25rem' }} />}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <Link to="/products" style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>
              Products
            </Link>

            {cartLink}

            {/* User Auth State */}
            {isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                {isAdmin && (
                  <Link to="/admin" className="btn btn-outline" style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}>
                    <ShieldAlert style={{ width: '0.875rem', height: '0.875rem' }} /> Admin Panel
                  </Link>
                )}

                <Link
                  to="/orders"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', height: '44px', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}
                >
                  <Package style={{ width: '1rem', height: '1rem' }} /> Orders
                </Link>

                <Link
                  to="/profile"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', height: '44px', fontSize: '0.875rem', color: 'var(--color-text-muted)', fontWeight: 600 }}
                >
                  <UserIcon style={{ width: '1rem', height: '1rem' }} /> {user?.name.split(' ')[0]}
                </Link>

                <button
                  onClick={handleLogout}
                  className="btn btn-secondary"
                  style={{ width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  title="Logout"
                  aria-label="Log out"
                >
                  <LogOut style={{ width: '1rem', height: '1rem', color: 'var(--color-danger)' }} />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <Link to="/login" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
                  Register
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact search row */}
      {isCompact && (
        <div style={{ padding: '0 1rem 0.625rem' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
            <input
              type="search"
              inputMode="search"
              placeholder="Search products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field"
              style={{ paddingLeft: '2.5rem', height: '44px', fontSize: '0.875rem' }}
            />
            <Search style={{ position: 'absolute', left: '0.875rem', width: '1rem', height: '1rem', color: 'var(--color-text-dim)' }} />
          </form>
        </div>
      )}

      {/* Compact navigation sheet */}
      {isCompact && menuOpen && (
        <div
          id="mobile-nav-sheet"
          style={{
            position: 'fixed',
            inset: '0',
            top: '104px',
            backgroundColor: 'rgba(8, 12, 22, 0.72)',
            zIndex: 99,
          }}
          onClick={() => setMenuOpen(false)}
        >
          <nav
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--color-surface)',
              borderBottom: '1px solid var(--color-border)',
              padding: '0.5rem 1rem 1rem',
              maxHeight: 'calc(100vh - 104px)',
              overflowY: 'auto',
            }}
          >
            <Link to="/products" style={rowStyle}>
              <Package style={{ width: '1.125rem', height: '1.125rem' }} /> Products
            </Link>

            {isAuthenticated ? (
              <>
                <Link to="/orders" style={rowStyle}>
                  <Package style={{ width: '1.125rem', height: '1.125rem' }} /> Orders
                </Link>
                <Link to="/profile" style={rowStyle}>
                  <UserIcon style={{ width: '1.125rem', height: '1.125rem' }} /> Profile
                </Link>
                {isAdmin && (
                  <Link to="/admin" style={rowStyle}>
                    <ShieldAlert style={{ width: '1.125rem', height: '1.125rem' }} /> Admin Panel
                  </Link>
                )}
                <div style={{ ...rowStyle, borderBottom: 'none', justifyContent: 'space-between', color: 'var(--color-text-muted)', fontSize: '0.8125rem', fontWeight: 500 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    ...rowStyle,
                    width: '100%',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    justifyContent: 'center',
                    color: 'var(--color-danger)',
                    background: 'transparent',
                    cursor: 'pointer',
                    marginTop: '0.5rem',
                  }}
                >
                  <LogOut style={{ width: '1.125rem', height: '1.125rem' }} /> Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" style={rowStyle}>
                  <UserIcon style={{ width: '1.125rem', height: '1.125rem' }} /> Log in
                </Link>
                <Link
                  to="/register"
                  style={{ ...rowStyle, borderBottom: 'none', justifyContent: 'center', backgroundColor: 'var(--color-primary)', color: '#ffffff', borderRadius: 'var(--radius-md)', marginTop: '0.5rem' }}
                >
                  Create an account
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
