import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import type { EndpointStatsResponse, MonitoringCheck, PaginatedResult, AlertEvent } from '../types';
import { analyticsApi } from '../services/analytics.api';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { ResponseTimeChart } from '../components/charts/ResponseTimeChart';
import { AvailabilityTimeline } from '../components/charts/AvailabilityTimeline';

export const EndpointDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [range, setRange] = useState('24h');
  const [stats, setStats] = useState<EndpointStatsResponse | null>(null);
  const [checks, setChecks] = useState<PaginatedResult<MonitoringCheck> | null>(null);
  const [alerts, setAlerts] = useState<PaginatedResult<AlertEvent> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetails = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      const [statsRes, checksRes, alertsRes] = await Promise.all([
        analyticsApi.getEndpointStats(id, range),
        analyticsApi.getEndpointChecks(id, page, 15),
        analyticsApi.getEndpointAlerts(id, 1, 5),
      ]);
      setStats(statsRes);
      setChecks(checksRes);
      setAlerts(alertsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch endpoint details');
    } finally {
      setLoading(false);
    }
  }, [id, range, page]);

  useEffect(() => {
    fetchDetails();
    const interval = setInterval(fetchDetails, 10000); // Poll details every 10s
    return () => clearInterval(interval);
  }, [fetchDetails]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Skeleton height="80px" />
        <Skeleton height="200px" />
        <Skeleton height="300px" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div>
        <ErrorBanner message={error || 'Endpoint not found'} onRetry={fetchDetails} />
        <Link to="/endpoints" className="btn btn-secondary">
          &larr; Back to Endpoints
        </Link>
      </div>
    );
  }

  const { endpoint, metrics, status } = stats;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header Breadcrumb */}
      <div>
        <Link to="/endpoints" style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: '8px', display: 'inline-block' }}>
          &larr; Back to Endpoints
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>{endpoint.name}</h1>
              <Badge status={status} />
            </div>
            <a
              href={endpoint.url}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: '0.9rem', color: 'var(--primary)', marginTop: '4px', display: 'inline-block' }}
            >
              {endpoint.url}
            </a>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            {['24h', '7d', '30d', 'all'].map((r) => (
              <button
                key={r}
                className={`btn btn-sm ${range === r ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setRange(r);
                  setPage(1);
                }}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Uptime Rate</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: metrics.uptimePercentage >= 95 ? 'var(--success)' : 'var(--danger)', marginTop: '4px' }}>
            {metrics.uptimePercentage}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{metrics.successfulChecks} / {metrics.totalChecks} Checks</div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Avg Latency</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
            {metrics.averageResponseTime} ms
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Min: {metrics.minimumResponseTime}ms | Max: {metrics.maximumResponseTime}ms</div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Latest Status Code</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: metrics.latestStatusCode && metrics.latestStatusCode < 400 ? 'var(--success)' : 'var(--danger)', marginTop: '4px' }}>
            {metrics.latestStatusCode || 'Err'}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{metrics.latestCheckTime ? new Date(metrics.latestCheckTime).toLocaleTimeString() : 'Never'}</div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Failed Checks</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: metrics.failedChecks > 0 ? 'var(--danger)' : 'var(--text-main)', marginTop: '4px' }}>
            {metrics.failedChecks}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Check interval: {endpoint.interval}s</div>
        </div>
      </div>

      {/* Response Time Chart & Availability Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
        <div className="glass-card" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', color: 'var(--text-main)' }}>
            📈 Response Time Latency (ms)
          </h2>
          <ResponseTimeChart checks={checks?.items || []} height={240} />
        </div>

        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', color: 'var(--text-main)' }}>
              🟢 Availability History Bar
            </h2>
            <AvailabilityTimeline checks={checks?.items || []} maxItems={40} />
          </div>

          <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--bg-card-border)' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '8px' }}>
              Recent Alert Events
            </h3>
            {(!alerts || alerts.items.length === 0) ? (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>No transition alerts for this endpoint.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {alerts.items.map((alert) => (
                  <div key={alert.id} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: alert.type === 'FAILURE' ? 'var(--danger)' : 'var(--success)' }}>
                      {alert.type}: {alert.message}
                    </span>
                    <span style={{ color: 'var(--text-dim)' }}>{new Date(alert.createdAt).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Check History Table */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>📋 Monitoring Check History</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
            Page {checks?.pagination.page} of {checks?.pagination.totalPages || 1}
          </span>
        </div>

        {(!checks || checks.items.length === 0) ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>No checks recorded yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Checked At</th>
                  <th>HTTP Code</th>
                  <th>Response Time</th>
                  <th>Error / Message</th>
                </tr>
              </thead>
              <tbody>
                {checks.items.map((check) => (
                  <tr key={check.id}>
                    <td>
                      <Badge status={check.isSuccess ? 'ONLINE' : 'OFFLINE'} size="sm" />
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{new Date(check.checkedAt).toLocaleString()}</td>
                    <td style={{ fontWeight: 600 }}>{check.statusCode || '—'}</td>
                    <td>{check.responseTime} ms</td>
                    <td style={{ color: check.isSuccess ? 'var(--text-dim)' : 'var(--danger)', fontSize: '0.85rem' }}>
                      {check.isSuccess ? 'Success' : check.errorMessage || 'Unknown Error'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {checks && checks.pagination.totalPages > 1 && (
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
              disabled={page >= checks.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next &rarr;
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
