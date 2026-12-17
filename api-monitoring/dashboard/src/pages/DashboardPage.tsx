import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { GlobalOverview, MonitoredEndpoint, AlertEvent } from '../types';
import { analyticsApi } from '../services/analytics.api';
import { endpointsApi } from '../services/endpoints.api';
import { EndpointCard } from '../components/endpoints/EndpointCard';
import { AddEndpointModal } from '../components/endpoints/AddEndpointModal';
import { EditEndpointModal } from '../components/endpoints/EditEndpointModal';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EmptyState } from '../components/common/EmptyState';
import { Badge } from '../components/common/Badge';

export const DashboardPage: React.FC = () => {
  const [overview, setOverview] = useState<GlobalOverview | null>(null);
  const [endpoints, setEndpoints] = useState<MonitoredEndpoint[]>([]);
  const [alerts, setAlerts] = useState<AlertEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState<MonitoredEndpoint | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [overviewRes, endpointsRes, alertsRes] = await Promise.all([
        analyticsApi.getGlobalOverview(),
        endpointsApi.getEndpoints(),
        analyticsApi.getAlerts(1, 5),
      ]);
      setOverview(overviewRes);
      setEndpoints(endpointsRes);
      setAlerts(alertsRes.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Poll dashboard data every 10s
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleToggleActive = async (endpoint: MonitoredEndpoint, isActive: boolean) => {
    try {
      const updated = await endpointsApi.updateEndpoint(endpoint.id, { isActive });
      setEndpoints((prev) => prev.map((ep) => (ep.id === endpoint.id ? updated : ep)));
      fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDelete = async (endpoint: MonitoredEndpoint) => {
    if (!window.confirm(`Are you sure you want to delete endpoint '${endpoint.name}'?`)) {
      return;
    }
    try {
      await endpointsApi.deleteEndpoint(endpoint.id);
      setEndpoints((prev) => prev.filter((ep) => ep.id !== endpoint.id));
      fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete endpoint');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Skeleton height="100px" />
        <Skeleton height="300px" />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* Header Banner */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-main)' }}>
            System Dashboard
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Real-time monitoring health, uptime analytics, and active endpoints.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          ➕ Add Monitored Endpoint
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Total Monitored</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
            {overview?.totalEndpoints || 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {overview?.activeEndpoints || 0} Active
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Online Endpoints</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)', marginTop: '4px' }}>
            {overview?.onlineEndpoints || 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Passing checks
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Offline Endpoints</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: (overview?.offlineEndpoints || 0) > 0 ? 'var(--danger)' : 'var(--text-main)', marginTop: '4px' }}>
            {overview?.offlineEndpoints || 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Failing or unreachable
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Avg Latency</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
            {overview?.averageResponseTime || 0} ms
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Across all checks
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>Average Uptime</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: (overview?.averageUptime || 0) >= 95 ? 'var(--success)' : 'var(--warning)', marginTop: '4px' }}>
            {overview?.averageUptime || 0}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Overall success rate
          </div>
        </div>
      </div>

      {/* Recent Failures & Recent Alerts Side-by-Side */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px' }}>
        {/* Recent Failures Box */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>⚠️ Recent Failures</h2>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Latest failed checks</span>
          </div>

          {(!overview?.recentFailures || overview.recentFailures.length === 0) ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '16px 0', textAlign: 'center' }}>
              🎉 No recent failures recorded. All endpoints healthy!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {overview.recentFailures.map((failure) => (
                <div
                  key={failure.id}
                  style={{
                    padding: '12px',
                    background: 'var(--danger-bg)',
                    border: '1px solid var(--danger-border)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-main)' }}>
                      {failure.endpoint?.name || 'Unknown Endpoint'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '2px' }}>
                      {failure.errorMessage || `HTTP Status ${failure.statusCode}`}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textAlign: 'right' }}>
                    {new Date(failure.checkedAt).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Alerts Feed */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>🔔 System Alert Events</h2>
            <Link to="/alerts" className="link-tap" style={{ fontSize: '0.75rem', color: 'var(--primary-text)' }}>
              View All &rarr;
            </Link>
          </div>

          {alerts.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '16px 0', textAlign: 'center' }}>
              No alert transition events recorded.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    padding: '12px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--bg-card-border)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Badge status={alert.type} size="sm" />
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-main)' }}>
                        {alert.message}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                        {alert.endpoint?.name}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                    {new Date(alert.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Monitored Endpoints Grid */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>Monitored Endpoints</h2>
          <Link to="/endpoints" className="link-tap" style={{ fontSize: '0.875rem', color: 'var(--primary-text)', fontWeight: 600 }}>
            Manage All Endpoints ({endpoints.length}) &rarr;
          </Link>
        </div>

        {endpoints.length === 0 ? (
          <EmptyState
            title="No Monitored Endpoints"
            description="Add your first URL or API endpoint to start automated health & latency monitoring."
            action={
              <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
                ➕ Add Monitored Endpoint
              </button>
            }
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
            {endpoints.map((ep) => (
              <EndpointCard
                key={ep.id}
                endpoint={ep}
                onEdit={(endpoint) => setEditingEndpoint(endpoint)}
                onDelete={handleDelete}
                onToggleActive={handleToggleActive}
              />
            ))}
          </div>
        )}
      </div>

      <AddEndpointModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(newEp) => {
          setEndpoints((prev) => [newEp, ...prev]);
          fetchData();
        }}
      />

      <EditEndpointModal
        isOpen={!!editingEndpoint}
        endpoint={editingEndpoint}
        onClose={() => setEditingEndpoint(null)}
        onSuccess={(updated) => {
          setEndpoints((prev) => prev.map((ep) => (ep.id === updated.id ? updated : ep)));
          fetchData();
        }}
      />
    </div>
  );
};
