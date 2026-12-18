import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar } from 'lucide-react';
import { Order } from '../../types';
import { orderService } from '../../services/order.service';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { formatOrderNumber } from '../../utils/formatters';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await orderService.getOrderById(id);
      setOrder(data);
    } catch (err: any) {
      setError(err.message || 'Order receipt not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  if (loading) return <LoadingSpinner message="Retrieving order receipt..." />;
  if (error || !order) return <ErrorMessage message={error || 'Order not found'} onRetry={fetchOrder} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '840px', margin: '0 auto', width: '100%' }}>
      <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem', fontWeight: 500 }}>
        <ArrowLeft style={{ width: '1rem', height: '1rem' }} /> Back to Orders
      </Link>

      <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
        {/* Header Summary */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.25rem', gap: '1rem' }}>
          <div>
            <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-dim)', textTransform: 'uppercase' }}>Official Receipt</span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text)' }}>Order {formatOrderNumber(order.id)}</h2>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginTop: '0.25rem' }}>
              <Calendar style={{ width: '0.875rem', height: '0.875rem' }} /> {formatDate(order.createdAt)}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Badge status={order.status} />
          </div>
        </div>

        {/* Shipping Address */}
        <div style={{ backgroundColor: 'var(--color-bg)', padding: '1.25rem', borderRadius: 'var(--radius-md)', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          <MapPin style={{ width: '1.25rem', height: '1.25rem', color: 'var(--color-link)', marginTop: '0.125rem' }} />
          <div>
            <h5 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)', marginBottom: '0.25rem' }}>Shipping Address</h5>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>{order.shippingAddress}</p>
          </div>
        </div>

        {/* Itemized Table */}
        <div>
          <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text)', marginBottom: '1rem' }}>Itemized Order Details</h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {order.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 0', borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <img src={item.product.imageUrl} alt={item.product.name} style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
                  <div>
                    <h5 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-text)' }}>{item.product.name}</h5>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Quantity: {item.quantity} × {formatCurrency(item.unitPrice)}</span>
                  </div>
                </div>
                <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text)' }}>
                  {formatCurrency(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Total Calculation */}
        <div style={{ alignSelf: 'flex-end', width: '100%', maxWidth: '300px', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9375rem', paddingTop: '0.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
            <span>Subtotal:</span>
            <span>{formatCurrency(order.totalAmount)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
            <span>Shipping:</span>
            <span style={{ color: 'var(--color-success)' }}>FREE</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-link)' }}>
            <span>Total Paid:</span>
            <span>{formatCurrency(order.totalAmount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
