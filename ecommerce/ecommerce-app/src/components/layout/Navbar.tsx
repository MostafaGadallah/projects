import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Search, ShoppingCart, User as UserIcon, LogOut, ShieldAlert, Package, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <header style={{ backgroundColor: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', position: 'sticky', top: 0, zIndex: 100 }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0.875rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem' }}>
        
        {/* Brand Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', textDecoration: 'none' }}>
          <div style={{ width: '2.375rem', height: '2.375rem', borderRadius: 'var(--radius-md)', background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShoppingBag style={{ width: '1.25rem', height: '1.25rem', color: '#ffffff' }} />
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--color-text)' }}>
            APEX<span style={{ color: 'var(--color-primary)' }}>STORE</span>
          </span>
        </Link>

        {/* Global Search Bar */}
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

        {/* Desktop Navigation Links & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <Link to="/products" style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-text-muted)', transition: 'color var(--transition-fast)' }}>
            Products
          </Link>

          {/* Cart Icon Badge */}
          <Link to="/cart" style={{ position: 'relative', display: 'flex', alignItems: 'center', padding: '0.5rem', borderRadius: 'var(--radius-md)', color: 'var(--color-text)' }}>
            <ShoppingCart style={{ width: '1.375rem', height: '1.375rem' }} />
            {itemCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-2px',
                  backgroundColor: 'var(--color-primary)',
                  color: '#ffffff',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  width: '1.25rem',
                  height: '1.25rem',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {itemCount}
              </span>
            )}
          </Link>

          {/* User Auth State */}
          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
              {isAdmin && (
                <Link to="/admin" className="btn btn-outline" style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}>
                  <ShieldAlert style={{ width: '0.875rem', height: '0.875rem' }} /> Admin Panel
                </Link>
              )}

              <Link to="/orders" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                <Package style={{ width: '1rem', height: '1rem' }} /> Orders
              </Link>

              <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.875rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                <UserIcon style={{ width: '1rem', height: '1rem' }} /> {user?.name.split(' ')[0]}
              </Link>

              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="btn btn-secondary"
                style={{ padding: '0.4rem', borderRadius: 'var(--radius-md)' }}
                title="Logout"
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
      </div>
    </header>
  );
};
