import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ArrowRight, ArrowLeft, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/formatters';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';

export const CartPage: React.FC = () => {
  const { cart, isLoading, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  if (isLoading && !cart) {
    return <LoadingSpinner message="Loading your cart..." />;
  }

  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag style={{ width: '3.5rem', height: '3.5rem', color: 'var(--color-link)' }} />}
        title="Your Shopping Cart is Empty"
        description="Explore our catalog to discover latest tech, fashion, and home accessories."
        actionLabel="Start Shopping"
        onAction={() => navigate('/products')}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text)' }}>
          Shopping Cart ({cart.totalItems} {cart.totalItems === 1 ? 'item' : 'items'})
        </h1>
        <button onClick={clearCart} className="btn btn-secondary" style={{ fontSize: '0.8125rem' }}>
          <Trash2 style={{ width: '0.875rem', height: '0.875rem' }} /> Clear Cart
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', alignItems: 'start' }}>
        {/* Cart Item List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 2 }}>
          {cart.items.map((item) => (
            <div key={item.id} className="card cart-line" style={{ padding: '1.25rem' }}>
              <img
                src={item.product.imageUrl}
                alt={item.product.name}
                style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-bg)' }}
              />

              <div className="cart-line__title" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <Link to={`/products/${item.product.id}`} className="cart-line__name" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-text)', textDecoration: 'none' }}>
                  {item.product.name}
                </Link>
                <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                  Unit Price: {formatCurrency(item.unitPrice)}
                </span>
                {!item.isAvailable && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-danger)', fontWeight: 600 }}>
                    Exceeds available stock ({item.product.stock})
                  </span>
                )}
              </div>

              {/* Quantity Modifier */}
              <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                  style={{ padding: '0.375rem 0.625rem', background: 'none', border: 'none', color: 'var(--color-text)', cursor: 'pointer', fontWeight: 700 }}
                >
                  -
                </button>
                <span style={{ padding: '0 0.625rem', fontSize: '0.875rem', fontWeight: 600 }}>{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, Math.min(item.product.stock, item.quantity + 1))}
                  style={{ padding: '0.375rem 0.625rem', background: 'none', border: 'none', color: 'var(--color-text)', cursor: 'pointer', fontWeight: 700 }}
                >
                  +
                </button>
              </div>

              {/* Subtotal & Delete */}
              <div className="cart-line__actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.375rem', minWidth: '90px', marginLeft: 'auto' }}>
                <span style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--color-link)', whiteSpace: 'nowrap' }}>
                  {formatCurrency(item.subtotal)}
                </span>
                <button
                  onClick={() => removeFromCart(item.id)}
                  style={{ background: 'none', border: 'none', color: 'var(--color-text-dim)', cursor: 'pointer', padding: '0.25rem' }}
                  title="Remove item"
                >
                  <Trash2 style={{ width: '1rem', height: '1rem' }} />
                </button>
              </div>
            </div>
          ))}

          <Link to="/products" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-link)', fontSize: '0.875rem', fontWeight: 600, marginTop: '0.5rem' }}>
            <ArrowLeft style={{ width: '1rem', height: '1rem' }} /> Continue Shopping
          </Link>
        </div>

        {/* Order Summary Box */}
        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1 }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-text)', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
            Order Summary
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
              <span>Items Total ({cart.totalItems}):</span>
              <span style={{ color: 'var(--color-text)', fontWeight: 600 }}>{formatCurrency(cart.totalAmount)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
              <span>Estimated Shipping:</span>
              <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>FREE</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border)', paddingTop: '0.875rem', fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-text)' }}>
              <span>Grand Total:</span>
              <span style={{ color: 'var(--color-link)' }}>{formatCurrency(cart.totalAmount)}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/checkout')}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.875rem', fontSize: '1rem', marginTop: '0.5rem' }}
          >
            Proceed to Checkout <ArrowRight style={{ width: '1.125rem', height: '1.125rem' }} />
          </button>
        </div>
      </div>
    </div>
  );
};
