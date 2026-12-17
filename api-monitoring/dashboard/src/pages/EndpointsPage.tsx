import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { MonitoredEndpoint } from '../types';
import { endpointsApi } from '../services/endpoints.api';
import { AddEndpointModal } from '../components/endpoints/AddEndpointModal';
import { EditEndpointModal } from '../components/endpoints/EditEndpointModal';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EmptyState } from '../components/common/EmptyState';

export const EndpointsPage: React.FC = () => {
  const [endpoints, setEndpoints] = useState<MonitoredEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState<MonitoredEndpoint | null>(null);

  const fetchEndpoints = useCallback(async () => {
    try {
      setError(null);
      const data = await endpointsApi.getEndpoints();
      setEndpoints(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch endpoints');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEndpoints();
  }, [fetchEndpoints]);

  const handleToggleActive = async (endpoint: MonitoredEndpoint, isActive: boolean) => {
    try {
      const updated = await endpointsApi.updateEndpoint(endpoint.id, { isActive });
      setEndpoints((prev) => prev.map((ep) => (ep.id === endpoint.id ? updated : ep)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update active state');
    }
  };

  const handleDelete = async (endpoint: MonitoredEndpoint) => {
    if (!window.confirm(`Are you sure you want to delete '${endpoint.name}'?`)) return;
    try {
      await endpointsApi.deleteEndpoint(endpoint.id);
      setEndpoints((prev) => prev.filter((ep) => ep.id !== endpoint.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete endpoint');
    }
  };

  const filteredEndpoints = endpoints.filter(
    (ep) =>
      ep.name.toLowerCase().includes(search.toLowerCase()) ||
      ep.url.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {error && <ErrorBanner message={error} onRetry={fetchEndpoints} />}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>Endpoint Management</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Configure and manage all registered monitored endpoints.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          ➕ Add New Endpoint
        </button>
      </div>

      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="🔍 Search endpoints by name or URL..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '400px',
            padding: '10px 16px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--bg-card-border)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--text-main)',
            fontSize: '0.9rem',
          }}
        />
      </div>

      {loading ? (
        <Skeleton count={5} height="48px" />
      ) : filteredEndpoints.length === 0 ? (
        <EmptyState
          title="No Endpoints Found"
          description={search ? `No endpoints match '${search}'.` : 'No monitored endpoints created yet.'}
        />
      ) : (
        <div className="glass-card" style={{ overflowX: 'auto' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Endpoint Name</th>
                <th>URL</th>
                <th>Interval</th>
                <th>Created</th>
                <th style={{ textAnchor: 'end', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEndpoints.map((ep) => (
                <tr key={ep.id}>
                  <td>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={ep.isActive}
                        onChange={(e) => handleToggleActive(ep, e.target.checked)}
                      />
                      <span className="slider" />
                    </label>
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    <Link to={`/endpoints/${ep.id}`} style={{ color: 'var(--text-main)' }}>
                      {ep.name}
                    </Link>
                  </td>
                  <td className="cell-url" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    <a href={ep.url} target="_blank" rel="noreferrer" title={ep.url}>
                      {ep.url}
                    </a>
                  </td>
                  <td>{ep.interval} seconds</td>
                  <td className="cell-nowrap" style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                    {new Date(ep.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                      <Link to={`/endpoints/${ep.id}`} className="btn btn-sm btn-secondary">
                        View
                      </Link>
                      <button className="btn btn-sm btn-secondary" onClick={() => setEditingEndpoint(ep)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(ep)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AddEndpointModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(newEp) => setEndpoints((prev) => [newEp, ...prev])}
      />

      <EditEndpointModal
        isOpen={!!editingEndpoint}
        endpoint={editingEndpoint}
        onClose={() => setEditingEndpoint(null)}
        onSuccess={(updated) => setEndpoints((prev) => prev.map((ep) => (ep.id === updated.id ? updated : ep)))}
      />
    </div>
  );
};
