import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { MonitoredEndpoint, EndpointStatsResponse } from '../../types';
import { analyticsApi } from '../../services/analytics.api';
import { Badge } from '../common/Badge';

interface EndpointCardProps {
  endpoint: MonitoredEndpoint;
  onEdit: (endpoint: MonitoredEndpoint) => void;
  onDelete: (endpoint: MonitoredEndpoint) => void;
  onToggleActive: (endpoint: MonitoredEndpoint, isActive: boolean) => void;
}

export const EndpointCard: React.FC<EndpointCardProps> = ({
  endpoint,
  onEdit,
  onDelete,
  onToggleActive,
}) => {
  const [stats, setStats] = useState<EndpointStatsResponse | null>(null);

  useEffect(() => {
    let isMounted = true;
    analyticsApi
      .getEndpointStats(endpoint.id, '24h')
      .then((res) => {
        if (isMounted) setStats(res);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [endpoint.id]);

  const status = stats?.status || 'UNKNOWN';
  const latestResponseTime = stats?.metrics.latestResponseTime;
  const uptime = stats?.metrics.uptimePercentage ?? 0;

  return (
    <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ overflow: 'hidden' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
            <Link to={`/endpoints/${endpoint.id}`}>
              {endpoint.name}
            </Link>
          </h3>
          <a
            href={endpoint.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textOverflow: 'ellipsis', overflow: 'hidden', display: 'block', whiteSpace: 'nowrap' }}
          >
            {endpoint.url}
          </a>
        </div>
        <Badge status={status} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', background: 'rgba(0,0,0,0.2)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Uptime</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: uptime >= 95 ? 'var(--success)' : uptime >= 80 ? 'var(--warning)' : 'var(--danger)' }}>
            {uptime}%
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Latency</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
            {latestResponseTime !== null && latestResponseTime !== undefined ? `${latestResponseTime}ms` : '—'}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Interval</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
            {endpoint.interval}s
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label className="switch">
            <input
              type="checkbox"
              checked={endpoint.isActive}
              onChange={(e) => onToggleActive(endpoint, e.target.checked)}
            />
            <span className="slider" />
          </label>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {endpoint.isActive ? 'Active' : 'Paused'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          <Link to={`/endpoints/${endpoint.id}`} className="btn btn-sm btn-secondary">
            Details
          </Link>
          <button className="btn btn-sm btn-secondary" onClick={() => onEdit(endpoint)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => onDelete(endpoint)}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};
