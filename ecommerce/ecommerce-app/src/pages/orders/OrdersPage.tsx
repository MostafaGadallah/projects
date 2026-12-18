import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, Calendar } from 'lucide-react';
import { Order } from '../../types';
import { orderService } from '../../services/order.service';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { formatOrderNumber } from '../../utils/formatters';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await orderService.getUserOrders();
      setOrders(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch your order history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) return <LoadingSpinner message="Loading your order history..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchOrders} />;

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<Package style={{ width: '3.5rem', height: '3.5rem', color: 'var(--color-link)' }} />}
        title="No Orders Placed Yet"
        description="When you place orders, their real-time status and receipts will appear here."
        actionLabel="Explore Catalog"
        onAction={() => window.location.href = '/products'}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text)' }}>Order History</h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {orders.map((order) => (
          <div key={order.id} className="card card-hover" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.875rem', gap: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Order {formatOrderNumber(order.id)}</span>
                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginTop: '0.25rem' }}>
                  <Calendar style={{ width: '0.875rem', height: '0.875rem' }} /> Placed on {formatDate(order.createdAt)}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Badge status={order.status} />
                <span style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--color-link)' }}>
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </div>

            {/* Item Previews */}
            <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
              {order.items.map((item) => (
                <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: '220px', backgroundColor: 'var(--color-bg)', padding: '0.625rem', borderRadius: 'var(--radius-md)' }}>
                  <img src={item.product.imageUrl} alt={item.product.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
                  <div style={{ overflow: 'hidden' }}>
                    <h5 style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.product.name}</h5>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Qty: {item.quantity} × {formatCurrency(item.unitPrice)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ alignSelf: 'flex-end' }}>
              <Link to={`/orders/${order.id}`} className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}>
                View Full Order Receipt <ArrowRight style={{ width: '0.875rem', height: '0.875rem' }} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
