import React, { useEffect, useState } from 'react';
import { Order, OrderStatus } from '../../types';
import { orderService } from '../../services/order.service';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Search } from 'lucide-react';
import { formatOrderNumber } from '../../utils/formatters';

const statuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await orderService.getAllOrdersAdmin();
      setOrders(data);
    } catch (err) {
      console.error('Failed to fetch admin orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      setUpdatingId(orderId);
      const updated = await orderService.updateOrderStatusAdmin(orderId, newStatus);
      setOrders(orders.map((o) => (o.id === orderId ? updated : o)));
    } catch (err: any) {
      alert(err.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter && o.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const haystack = [formatOrderNumber(o.id), o.id, o.user?.name ?? '', o.user?.email ?? '', o.shippingAddress ?? '', o.city ?? '']
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text)' }}>Order Management</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Fulfill orders, track shipping, and update customer order status.</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order, customer or email"
              aria-label="Search orders"
              className="input-field"
              style={{ width: '260px', height: '2.5rem', paddingLeft: '2.25rem' }}
            />
            <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', width: '1rem', height: '1rem', color: 'var(--color-text-dim)' }} />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="input-field"
            style={{ width: '200px', height: '2.5rem' }}
          >
            <option value="">All Statuses ({orders.length})</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '-0.5rem' }}>
        {filteredOrders.length} of {orders.length} {orders.length === 1 ? 'order' : 'orders'}
        {filteredOrders.length !== orders.length ? ' shown' : ''}
      </p>

      {loading ? (
        <LoadingSpinner message="Loading customer orders..." />
      ) : (
        <div className="card" style={{ padding: '1rem', overflowX: 'auto' }}>
          <table className="admin-table admin-table--orders" style={{ width: '100%', minWidth: '760px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                <th style={{ padding: '0.75rem' }}>Order ID</th>
                <th style={{ padding: '0.75rem' }}>Customer</th>
                <th style={{ padding: '0.75rem' }}>Date</th>
                <th style={{ padding: '0.75rem' }}>Items</th>
                <th style={{ padding: '0.75rem' }}>Total</th>
                <th style={{ padding: '0.75rem' }}>Status</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => (
                <tr key={o.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--color-text)' }}>{formatOrderNumber(o.id)}</td>
                  <td style={{ padding: '0.75rem' }}>
                    <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>{o.user?.name || 'Customer'}</div>
                    <div className="admin-table__sub" style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>{o.user?.email}</div>
                  </td>
                  <td style={{ padding: '0.75rem', color: 'var(--color-text-muted)' }}>{formatDate(o.createdAt)}</td>
                  <td style={{ padding: '0.75rem', color: 'var(--color-text-muted)' }}>{o.items.length} item(s)</td>
                  <td style={{ padding: '0.75rem', fontWeight: 700, color: 'var(--color-link)' }}>{formatCurrency(o.totalAmount)}</td>
                  <td style={{ padding: '0.75rem' }}><Badge status={o.status} /></td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                    <select
                      value={o.status}
                      disabled={updatingId === o.id}
                      onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                      className="input-field"
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', width: '130px', height: 'auto' }}
                    >
                      {statuses.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
