import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, ShoppingCart, Check, ArrowLeft, MessageSquarePlus, Trash2 } from 'lucide-react';
import { Product, Review } from '../../types';
import { productService } from '../../services/product.service';
import { reviewService } from '../../services/review.service';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorMessage } from '../../components/common/ErrorMessage';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user, isAuthenticated, isAdmin } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [isAdded, setIsAdded] = useState<boolean>(false);

  // Review Form State
  const [newRating, setNewRating] = useState<number>(5);
  const [newComment, setNewComment] = useState<string>('');
  const [reviewSubmitting, setReviewSubmitting] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const fetchProductDetails = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await productService.getProductById(id);
      setProduct(data);
      if (data.reviews) {
        setReviews(data.reviews);
      }
    } catch (err: any) {
      setError(err.message || 'Product not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [id]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      setIsAdding(true);
      await addToCart(product.id, quantity);
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2500);
    } catch (err: any) {
      alert(err.message || 'Failed to add item to cart');
    } finally {
      setIsAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    try {
      setReviewSubmitting(true);
      setReviewError(null);
      const created = await reviewService.createReview(product.id, {
        rating: newRating,
        comment: newComment,
      });
      setReviews([created, ...reviews]);
      setNewComment('');
      setNewRating(5);
    } catch (err: any) {
      setReviewError(err.message || 'Failed to post review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      await reviewService.deleteReview(reviewId);
      setReviews(reviews.filter((r) => r.id !== reviewId));
    } catch (err: any) {
      alert(err.message || 'Failed to delete review');
    }
  };

  if (loading) return <LoadingSpinner message="Fetching product details..." />;
  if (error || !product) return <ErrorMessage message={error || 'Product not found'} onRetry={fetchProductDetails} />;

  const isOutOfStock = product.stock <= 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
      {/* Back Link */}
      <Link to="/products" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem', textDecoration: 'none', fontWeight: 500 }}>
        <ArrowLeft style={{ width: '1rem', height: '1rem' }} /> Back to catalog
      </Link>

      {/* Main Product Info Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem', alignItems: 'start' }}>
        {/* Product Image */}
        <div className="card" style={{ padding: '1rem', overflow: 'hidden' }}>
          <img
            src={product.imageUrl}
            alt={product.name}
            style={{ width: '100%', height: 'auto', maxHeight: '480px', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
          />
        </div>

        {/* Product Details & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {product.category && (
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-link)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {product.category.name}
            </span>
          )}

          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-text)', lineHeight: 1.2 }}>
            {product.name}
          </h1>

          {/* Rating Summary */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {product.rating ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      style={{
                        width: '1.125rem',
                        height: '1.125rem',
                        fill: star <= Math.round(product.rating) ? '#f59e0b' : 'none',
                        color: star <= Math.round(product.rating) ? '#f59e0b' : 'var(--color-text-dim)',
                      }}
                    />
                  ))}
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  {product.rating.toFixed(1)} / 5
                </span>
              </>
            ) : (
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                No reviews yet
              </span>
            )}
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
              ({reviews.length} customer reviews)
            </span>
          </div>

          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-link)' }}>
            {formatCurrency(product.price)}
          </div>

          <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', lineHeight: 1.6 }}>
            {product.description}
          </p>

          <div style={{ borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)', padding: '1.25rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>Availability:</span>
              <span className={`badge ${isOutOfStock ? 'badge-cancelled' : 'badge-delivered'}`}>
                {isOutOfStock ? 'Out of Stock' : `${product.stock} In Stock`}
              </span>
            </div>

            {!isOutOfStock && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>Quantity:</span>
                <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    style={{ padding: '0.5rem 0.875rem', background: 'none', border: 'none', color: 'var(--color-text)', cursor: 'pointer', fontWeight: 700 }}
                  >
                    -
                  </button>
                  <span style={{ padding: '0 0.75rem', fontSize: '0.9375rem', fontWeight: 600 }}>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    style={{ padding: '0.5rem 0.875rem', background: 'none', border: 'none', color: 'var(--color-text)', cursor: 'pointer', fontWeight: 700 }}
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock || isAdding}
            className={`btn ${isAdded ? 'btn-secondary' : 'btn-primary'}`}
            style={{ padding: '0.875rem 2rem', fontSize: '1rem', width: '100%' }}
          >
            {isAdded ? (
              <>
                <Check style={{ width: '1.25rem', height: '1.25rem', color: 'var(--color-success)' }} /> Added to Cart
              </>
            ) : (
              <>
                <ShoppingCart style={{ width: '1.25rem', height: '1.25rem' }} /> Add to Cart ({quantity})
              </>
            )}
          </button>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section style={{ borderTop: '1px solid var(--color-border)', paddingTop: '2.5rem' }}>
        <h3 style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-text)', marginBottom: '1.5rem' }}>
          Customer Reviews & Ratings
        </h3>

        {/* Post Review Form */}
        {isAuthenticated ? (
          <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-text)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MessageSquarePlus style={{ width: '1.125rem', height: '1.125rem', color: 'var(--color-link)' }} /> Write a Product Review
            </h4>

            {reviewError && (
              <p className="input-error" style={{ marginBottom: '1rem' }}>{reviewError}</p>
            )}

            <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <span className="input-label" id="review-rating-label">
                  Select Rating
                </span>
                <div role="group" aria-labelledby="review-rating-label" style={{ display: 'flex', gap: '0.5rem' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewRating(star)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }}
                    >
                      <Star
                        style={{
                          width: '1.5rem',
                          height: '1.5rem',
                          fill: star <= newRating ? '#f59e0b' : 'none',
                          color: star <= newRating ? '#f59e0b' : 'var(--color-text-dim)',
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="productdetailpage-your-experience-review" className="input-label">Your Experience / Review</label>
                <textarea id="productdetailpage-your-experience-review"
                  rows={3}
                  placeholder="Share details about build quality, performance, and features..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              <button type="submit" disabled={reviewSubmitting || !newComment.trim()} className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                {reviewSubmitting ? 'Posting Review...' : 'Submit Review'}
              </button>
            </form>
          </div>
        ) : (
          <div className="card" style={{ padding: '1.25rem', marginBottom: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            Please <Link to="/login" style={{ color: 'var(--color-link)', fontWeight: 600 }}>log in</Link> to write a review for this product.
          </div>
        )}

        {/* Review List */}
        {reviews.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9375rem' }}>No reviews have been written for this product yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {reviews.map((rev) => (
              <div key={rev.id} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <div>
                    <h5 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)' }}>{rev.user.name}</h5>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>{formatDate(rev.createdAt)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.125rem' }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          style={{
                            width: '0.875rem',
                            height: '0.875rem',
                            fill: s <= rev.rating ? '#f59e0b' : 'none',
                            color: s <= rev.rating ? '#f59e0b' : 'var(--color-text-dim)',
                          }}
                        />
                      ))}
                    </div>
                    {(user?.id === rev.userId || isAdmin) && (
                      <button
                        onClick={() => handleDeleteReview(rev.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', padding: '0.25rem' }}
                        title="Delete Review"
                      >
                        <Trash2 style={{ width: '0.875rem', height: '0.875rem' }} />
                      </button>
                    )}
                  </div>
                </div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', lineHeight: 1.5 }}>{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
