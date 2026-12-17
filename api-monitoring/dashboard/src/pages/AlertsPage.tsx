import React, { useState, useEffect, useCallback } from 'react';
import type { AlertEvent, PaginatedResult } from '../types';
import { analyticsApi } from '../services/analytics.api';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EmptyState } from '../components/common/EmptyState';

export const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<PaginatedResult<AlertEvent> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    try {
      setError(null);
      const res = await analyticsApi.getAlerts(page, 20);
      setAlerts(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch alert history');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {error && <ErrorBanner message={error} onRetry={fetchAlerts} />}

      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>Alert Events History</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Real-time record of endpoint failure and recovery state transitions.
        </p>
      </div>

      {loading ? (
        <Skeleton count={5} height="50px" />
      ) : !alerts || alerts.items.length === 0 ? (
        <EmptyState title="No Alert Events Recorded" description="System is running smoothly with no status transitions recorded." />
      ) : (
        <div className="glass-card" style={{ overflowX: 'auto', padding: '16px' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Endpoint</th>
                <th>Message</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {alerts.items.map((alert) => (
                <tr key={alert.id}>
                  <td>
                    <Badge status={alert.type} size="sm" />
                  </td>
                  <td style={{ fontWeight: 600 }}>{alert.endpoint?.name || 'Unknown Endpoint'}</td>
                  <td className="cell-msg">{alert.message}</td>
                  <td className="cell-nowrap" style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                    {new Date(alert.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {alerts.pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
              <button
                className="btn btn-sm btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                &larr; Previous
              </button>
              <button
                className="btn btn-sm btn-secondary"
                disabled={page >= alerts.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next &rarr;
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
