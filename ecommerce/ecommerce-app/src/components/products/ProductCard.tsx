import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Star, ShoppingCart, Check } from 'lucide-react';
import { Product } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [isAdded, setIsAdded] = useState<boolean>(false);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      setIsAdding(true);
      await addToCart(product.id, 1);
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
    } catch (err) {
      console.error('Add to cart failed:', err);
    } finally {
      setIsAdding(false);
    }
  };

  const isOutOfStock = product.stock <= 0;

  return (
    <div className="card card-hover" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <Link to={`/products/${product.id}`} style={{ position: 'relative', display: 'block', width: '100%', paddingTop: '75%', backgroundColor: 'var(--color-bg)', overflow: 'hidden', borderRadius: 'var(--radius-md)' }}>
        <img
          src={product.imageUrl}
          alt={product.name}
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
          loading="lazy"
        />
        {product.category && (
          <span
            style={{
              position: 'absolute',
              top: '0.75rem',
              left: '0.75rem',
              backgroundColor: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(4px)',
              color: 'var(--color-text)',
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '0.25rem 0.625rem',
              borderRadius: 'var(--radius-full)',
            }}
          >
            {product.category.name}
          </span>
        )}
      </Link>

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, paddingTop: '1rem', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          {product.rating ? (
            <>
              <Star style={{ width: '1rem', height: '1rem', fill: '#f59e0b', color: '#f59e0b' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>{product.rating}</span>
            </>
          ) : (
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>No reviews yet</span>
          )}
          {product.reviewCount ? (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              ({product.reviewCount})
            </span>
          ) : null}
        </div>

        <Link to={`/products/${product.id}`} style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-text)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.75rem', paddingTop: '2px', paddingBottom: '2px' }}>
          {product.name}
        </Link>

        <div style={{ marginTop: 'auto', paddingTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-link)' }}>
              {formatCurrency(product.price)}
            </span>
            <div style={{ fontSize: '0.75rem', color: isOutOfStock ? 'var(--color-danger)' : 'var(--color-success)', fontWeight: 500 }}>
              {isOutOfStock ? 'Out of Stock' : `${product.stock} in stock`}
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock || isAdding}
            className={`btn ${isAdded ? 'btn-secondary' : 'btn-primary'}`}
            style={{ padding: '0.5rem 0.875rem', fontSize: '0.8125rem' }}
          >
            {isAdded ? (
              <>
                <Check style={{ width: '1rem', height: '1rem', color: 'var(--color-success)' }} /> Added
              </>
            ) : (
              <>
                <ShoppingCart style={{ width: '1rem', height: '1rem' }} /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
