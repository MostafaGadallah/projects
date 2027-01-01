import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectApi } from '../../api/projectApi';
import { apiKeyApi } from '../../api/apiKeyApi';
import { usageApi } from '../../api/usageApi';
import { gatewayApi } from '../../api/gatewayApi';
import { ApiProject, ApiKey, ApiRequestLog, UsageSummary, RateLimitPolicy } from '../../types';

import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { OneTimeKeyModal } from '../../components/OneTimeKeyModal';
import { CodeBlock } from '../../components/CodeBlock';

import {
  FolderGit2,
  KeyRound,
  Activity,
  Zap,
  Gauge,
  AlertTriangle,
  Plus,
  Trash2,
  Sliders,
  Terminal,
  FileCode,
  ListFilter,
  CheckCircle,
  XCircle,
  Copy,
  Check,
  Send,
  Ban,
  Clock,
  Search,
} from 'lucide-react';

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<ApiProject | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'keys' | 'usage' | 'logs' | 'console' | 'settings'>('overview');
  const [loading, setLoading] = useState(true);

  // API Keys state
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [createKeyModalOpen, setCreateKeyModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [creatingKey, setCreatingKey] = useState(false);
  
  // Security One-Time Secret modal state
  const [oneTimeModalOpen, setOneTimeModalOpen] = useState(false);
  const [createdSecretKey, setCreatedSecretKey] = useState('');
  const [createdKeyName, setCreatedKeyName] = useState('');

  // Usage & Logs state
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [logs, setLogs] = useState<ApiRequestLog[]>([]);
  const [logPage, setLogPage] = useState(1);
  const [logTotalPages, setLogTotalPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState<ApiRequestLog | null>(null);

  // Settings & Rate limit state
  const [rateLimitPolicy, setRateLimitPolicy] = useState<RateLimitPolicy | null>(null);
  const [requestsPerWindow, setRequestsPerWindow] = useState(100);
  const [windowSeconds, setWindowSeconds] = useState(60);
  const [updatingPolicy, setUpdatingPolicy] = useState(false);
  const [policyMessage, setPolicyMessage] = useState<string | null>(null);

  // Console State
  const [consoleMethod, setConsoleMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [consoleSubPath, setConsoleSubPath] = useState('demo-api/products');
  const [consoleApiKey, setConsoleApiKey] = useState('');
  const [consoleBody, setConsoleBody] = useState('');
  const [consoleResponse, setConsoleResponse] = useState<any>(null);
  const [consoleSending, setConsoleSending] = useState(false);

  const loadProjectData = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const projRes = await projectApi.getProjectById(projectId);
      setProject(projRes.data?.project || null);

      const keysRes = await apiKeyApi.getProjectApiKeys(projectId);
      setKeys(keysRes.data?.keys || []);

      const usageRes = await usageApi.getProjectUsage(projectId);
      setUsage(usageRes.data || null);

      const logsRes = await usageApi.getProjectLogs({ projectId, page: 1, limit: 20 });
      setLogs(logsRes.data?.logs || []);
      setLogTotalPages(logsRes.pagination?.totalPages || 1);

      const policyRes = await projectApi.getRateLimitPolicy(projectId);
      if (policyRes.data?.policy) {
        setRateLimitPolicy(policyRes.data.policy);
        setRequestsPerWindow(policyRes.data.policy.requestsPerWindow);
        setWindowSeconds(policyRes.data.policy.windowSeconds);
      }
    } catch (err) {
      console.error('Failed to load project details', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  // Handle API Key Creation
  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !keyName) return;
    setCreatingKey(true);

    try {
      const res = await apiKeyApi.createApiKey(projectId, { name: keyName });
      if (res.success && res.data) {
        setCreatedKeyName(res.data.apiKey.name);
        setCreatedSecretKey(res.data.secretKey);
        setCreateKeyModalOpen(false);
        setKeyName('');
        setOneTimeModalOpen(true);
        // Refresh keys
        const keysRes = await apiKeyApi.getProjectApiKeys(projectId);
        setKeys(keysRes.data?.keys || []);
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create API key');
    } finally {
      setCreatingKey(false);
    }
  };

  // Handle Revoke Key
  const handleRevokeKey = async (keyId: string) => {
    if (!window.confirm('Are you sure you want to revoke this API key? Applications using it will immediately be blocked.')) return;
    try {
      await apiKeyApi.revokeApiKey(keyId);
      const keysRes = await apiKeyApi.getProjectApiKeys(projectId!);
      setKeys(keysRes.data?.keys || []);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to revoke key');
    }
  };

  // Handle Rate Limit Policy Update
  const handleUpdatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) return;
    setUpdatingPolicy(true);
    setPolicyMessage(null);

    try {
      const res = await projectApi.updateRateLimitPolicy(projectId, {
        requestsPerWindow,
        windowSeconds,
      });
      if (res.success) {
        setRateLimitPolicy(res.data?.policy || null);
        setPolicyMessage('Rate limit policy updated successfully!');
        setTimeout(() => setPolicyMessage(null), 3000);
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update rate limit policy');
    } finally {
      setUpdatingPolicy(false);
    }
  };

  // Handle Interactive Console Execution
  const handleSendConsoleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !consoleApiKey) {
      alert('Please select or enter an API Key');
      return;
    }
    setConsoleSending(true);

    let parsedBody = undefined;
    if (consoleMethod !== 'GET' && consoleBody.trim()) {
      try {
        parsedBody = JSON.parse(consoleBody);
      } catch {
        alert('Invalid JSON body format');
        setConsoleSending(false);
        return;
      }
    }

    const res = await gatewayApi.executeGatewayRequest({
      projectId,
      subPath: consoleSubPath,
      method: consoleMethod,
      apiKey: consoleApiKey,
      body: parsedBody,
    });

    setConsoleResponse(res);
    setConsoleSending(false);

    // Refresh logs and usage after console test request
    loadProjectData();
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading project workspace...</div>;
  }

  if (!project) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--danger)' }}>Project not found or access denied.</div>;
  }

  const gatewayBaseUrl = `${window.location.origin}/gateway/${project.id}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div className="card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <FolderGit2 size={24} style={{ color: 'var(--accent-primary)' }} />
              <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {project.name}
              </h1>
              <Badge status={project.status} label={project.status} />
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
              {project.description || 'No description provided.'}
            </p>
          </div>

          <button onClick={() => setCreateKeyModalOpen(true)} className="btn btn-primary project-header-action">
            <Plus size={18} />
            Generate API Key
          </button>
        </div>

        {/* Gateway URL Endpoint Notice */}
        <div
          style={{
            marginTop: '20px',
            backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.84rem' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Gateway Base URL:</span>
            <span className="code-font" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
              {gatewayBaseUrl}
            </span>
          </div>
          <span className="badge badge-info">X-API-Key Protected</span>
        </div>
      </div>

      {/* Workspace Navigation Tabs */}
      <div className="tabs-row" style={{ borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '24px' }}>
        {[
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'keys', label: `API Keys (${keys.length})`, icon: KeyRound },
          { id: 'usage', label: 'Usage Analytics', icon: Zap },
          { id: 'logs', label: 'Request Logs', icon: ListFilter },
          { id: 'console', label: 'Testing Console', icon: Terminal },
          { id: 'settings', label: 'Settings', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 4px',
                borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.9rem',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={18} style={{ color: isActive ? 'var(--accent-primary)' : 'inherit' }} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <StatCard title="API Keys" value={keys.length} icon={KeyRound} variant="purple" />
            <StatCard title="Total Requests" value={(usage?.totalRequests || 0).toLocaleString()} icon={Activity} variant="blue" />
            <StatCard title="Success Rate" value={`${usage?.successRate || 100}%`} icon={Zap} variant="emerald" />
            <StatCard title="Avg Latency" value={`${usage?.averageLatencyMs || 0} ms`} icon={Gauge} variant="blue" />
            <StatCard title="Rate Limited" value={usage?.rateLimitedRequests || 0} icon={AlertTriangle} variant="amber" />
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>
              Quick Gateway Integration Guide
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Send HTTP requests through the gateway by including your generated API Key in the <code>X-API-Key</code> request header.
            </p>

            <CodeBlock
              code={`curl -X GET ${gatewayBaseUrl}/demo-api/products \\\n  -H "X-API-Key: ${keys.length > 0 ? keys[0].keyPrefix + '••••••••' : 'sk_live_your_key_here'}"`}
            />
          </div>
        </div>
      )}

      {/* TAB 2: API KEYS */}
      {activeTab === 'keys' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                API Keys Management
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Secret keys are stored securely using SHA-256 hashes. Plaintext secrets are never stored.
              </p>
            </div>
            <button onClick={() => setCreateKeyModalOpen(true)} className="btn btn-primary btn-sm">
              <Plus size={16} />
              New Key
            </button>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Key Name</th>
                  <th>Key Prefix</th>
                  <th>Status</th>
                  <th>Created Date</th>
                  <th>Last Used</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No API keys created for this project yet. Generate a key to get started.
                    </td>
                  </tr>
                ) : (
                  keys.map((k) => (
                    <tr key={k.id}>
                      <td style={{ fontWeight: 600 }}>{k.name}</td>
                      <td className="code-font" style={{ color: 'var(--accent-text)' }}>
                        {k.keyPrefix}••••••••
                      </td>
                      <td>
                        <Badge status={k.status} label={k.status} />
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{new Date(k.createdAt).toLocaleDateString()}</td>
                      <td style={{ color: 'var(--text-muted)' }}>
                        {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : 'Never'}
                      </td>
                      <td>
                        {k.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleRevokeKey(k.id)}
                            className="btn btn-danger btn-sm"
                          >
                            <Ban size={14} />
                            Revoke
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Revoked</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: USAGE ANALYTICS */}
      {activeTab === 'usage' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <StatCard title="Total Requests" value={usage?.totalRequests || 0} icon={Activity} variant="blue" />
            <StatCard title="Successful" value={usage?.successfulRequests || 0} icon={CheckCircle} variant="emerald" />
            <StatCard title="Failed Reqs" value={usage?.failedRequests || 0} icon={XCircle} variant="rose" />
            <StatCard title="Rate-Limited" value={usage?.rateLimitedRequests || 0} icon={AlertTriangle} variant="amber" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* Method Breakdown */}
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
                HTTP Method Breakdown
              </h3>
              {Object.keys(usage?.methodBreakdown || {}).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No method traffic recorded</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {Object.entries(usage?.methodBreakdown || {}).map(([method, count]) => (
                    <div key={method} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px' }}>
                      <span className="code-font" style={{ fontWeight: 600, color: 'var(--accent-text)' }}>{method}</span>
                      <span style={{ fontWeight: 600 }}>{count} requests</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Endpoint Breakdown */}
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
                Top Endpoint Paths
              </h3>
              {Object.keys(usage?.endpointBreakdown || {}).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No endpoint traffic recorded</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {Object.entries(usage?.endpointBreakdown || {}).map(([endpoint, count]) => (
                    <div key={endpoint} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px' }}>
                      <span className="code-font" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{endpoint}</span>
                      <span style={{ fontWeight: 600 }}>{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: REQUEST LOGS */}
      {activeTab === 'logs' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              Request Logs ({logs.length})
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Click a log entry to inspect headers & error metadata</span>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Method</th>
                  <th>Path</th>
                  <th>Status</th>
                  <th>Latency</th>
                  <th>Request ID</th>
                  <th>API Key</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No request logs found for this project.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {new Date(log.requestTimestamp).toLocaleString()}
                      </td>
                      <td className="code-font" style={{ fontWeight: 600, color: 'var(--accent-text)' }}>
                        {log.method}
                      </td>
                      <td className="code-font" style={{ fontSize: '0.84rem' }}>
                        {log.path}
                      </td>
                      <td>
                        <Badge status={log.statusCode} label={`${log.statusCode}`} />
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{log.responseTimeMs} ms</td>
                      <td className="code-font" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {log.requestId}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {log.apiKey?.name || 'Direct / Anonymous'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: INTERACTIVE TESTING CONSOLE */}
      {activeTab === 'console' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Controls */}
          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
              Interactive Gateway Client
            </h3>

            <form onSubmit={handleSendConsoleRequest} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label htmlFor="projectdetailpage-target-api-key" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Target API Key *
                </label>
                {keys.length === 0 ? (
                  <div style={{ color: 'var(--warning)', fontSize: '0.84rem' }}>
                    No API keys found. Generate a key first to test the gateway.
                  </div>
                ) : (
                  <select id="projectdetailpage-target-api-key"
                    value={consoleApiKey}
                    onChange={(e) => setConsoleApiKey(e.target.value)}
                    className="input-field"
                  >
                    <option value="">-- Select or paste an API Key --</option>
                    {keys.map((k) => (
                      <option key={k.id} value={k.keyPrefix}>
                        {k.name} ({k.keyPrefix}••••) [{k.status}]
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="text"
                  placeholder="Or paste full raw secret key: sk_live_..."
                  value={consoleApiKey}
                  onChange={(e) => setConsoleApiKey(e.target.value)}
                  className="input-field"
                  style={{ marginTop: '8px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ width: '120px' }}>
                  <label htmlFor="projectdetailpage-method" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Method
                  </label>
                  <select id="projectdetailpage-method"
                    value={consoleMethod}
                    onChange={(e) => setConsoleMethod(e.target.value as any)}
                    className="input-field"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>

                <div style={{ flex: 1 }}>
                  <label htmlFor="projectdetailpage-sub-path" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Sub-Path
                  </label>
                  <input id="projectdetailpage-sub-path"
                    type="text"
                    value={consoleSubPath}
                    onChange={(e) => setConsoleSubPath(e.target.value)}
                    placeholder="demo-api/products"
                    className="input-field"
                  />
                </div>
              </div>

              {consoleMethod !== 'GET' && (
                <div>
                  <label htmlFor="projectdetailpage-json-request-body" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    JSON Request Body
                  </label>
                  <textarea id="projectdetailpage-json-request-body"
                    rows={4}
                    value={consoleBody}
                    onChange={(e) => setConsoleBody(e.target.value)}
                    placeholder='{ "name": "Smart Gateway Sensor", "price": 49.99, "category": "IoT", "stock": 100 }'
                    className="input-field code-font"
                  />
                </div>
              )}

              <button type="submit" disabled={consoleSending} className="btn btn-primary" style={{ height: '42px' }}>
                <Send size={18} />
                {consoleSending ? 'Executing Gateway Request...' : 'Send Gateway Request'}
              </button>
            </form>
          </div>

          {/* Response Viewer */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              Live Gateway Response Output
            </h3>

            {!consoleResponse ? (
              <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Select a key and click "Send Gateway Request" to view live response headers and payload.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Badge status={consoleResponse.status} label={`${consoleResponse.status} ${consoleResponse.statusText}`} />
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{consoleResponse.responseTimeMs} ms</span>
                  </div>
                  {consoleResponse.requestId && (
                    <span className="code-font" style={{ fontSize: '0.78rem', color: 'var(--accent-text)' }}>
                      ID: {consoleResponse.requestId}
                    </span>
                  )}
                </div>

                {/* Rate limit headers breakdown */}
                {(consoleResponse.rateLimitLimit || consoleResponse.rateLimitRemaining) && (
                  <div style={{ display: 'flex', gap: '12px', fontSize: '0.8rem', backgroundColor: 'var(--accent-light)', padding: '8px 12px', borderRadius: '4px', color: 'var(--accent-text)' }}>
                    <span>Limit: {consoleResponse.rateLimitLimit}</span>
                    <span>Remaining: {consoleResponse.rateLimitRemaining}</span>
                    <span>Reset: {consoleResponse.rateLimitReset}s</span>
                  </div>
                )}

                <CodeBlock code={JSON.stringify(consoleResponse.data, null, 2)} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: SETTINGS */}
      {activeTab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Rate Limit Configuration Form */}
          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Sliding Window Rate Limit Policy
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Configure maximum allowed requests per time window for API keys linked to this project.
            </p>

            {policyMessage && (
              <div style={{ color: 'var(--success)', backgroundColor: 'var(--success-bg)', padding: '10px', borderRadius: '4px', marginBottom: '16px', fontSize: '0.84rem' }}>
                {policyMessage}
              </div>
            )}

            <form onSubmit={handleUpdatePolicy} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '400px' }}>
              <div>
                <label htmlFor="projectdetailpage-requests-per-window" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Requests per Window
                </label>
                <input id="projectdetailpage-requests-per-window"
                  type="number"
                  required
                  min={1}
                  max={100000}
                  value={requestsPerWindow}
                  onChange={(e) => setRequestsPerWindow(Number(e.target.value))}
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="projectdetailpage-window-duration-seconds" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Window Duration (Seconds)
                </label>
                <input id="projectdetailpage-window-duration-seconds"
                  type="number"
                  required
                  min={1}
                  max={86400}
                  value={windowSeconds}
                  onChange={(e) => setWindowSeconds(Number(e.target.value))}
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={updatingPolicy} className="btn btn-primary" style={{ width: '160px' }}>
                {updatingPolicy ? 'Saving...' : 'Save Policy'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal isOpen={createKeyModalOpen} onClose={() => setCreateKeyModalOpen(false)} title="Generate New API Key">
        <form onSubmit={handleCreateApiKey} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label htmlFor="projectdetailpage-key-name" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Key Name *
            </label>
            <input id="projectdetailpage-key-name"
              type="text"
              required
              placeholder="e.g. Production Mobile Key"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              className="input-field"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
            <button type="button" onClick={() => setCreateKeyModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={creatingKey} className="btn btn-primary">
              {creatingKey ? 'Generating...' : 'Generate Secret Key'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Security One-Time Secret Reveal Modal */}
      <OneTimeKeyModal
        isOpen={oneTimeModalOpen}
        onClose={() => setOneTimeModalOpen(false)}
        keyName={createdKeyName}
        secretKey={createdSecretKey}
      />

      {/* Log Detail Drawer Modal */}
      <Modal isOpen={!!selectedLog} onClose={() => setSelectedLog(null)} title="Request Log Details">
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Badge status={selectedLog.statusCode} label={`${selectedLog.statusCode}`} />
              <span className="code-font" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{selectedLog.method}</span>
            </div>

            <div>
              <strong style={{ color: 'var(--text-secondary)' }}>Path:</strong>
              <div className="code-font" style={{ marginTop: '2px', wordBreak: 'break-all' }}>{selectedLog.path}</div>
            </div>

            <div>
              <strong style={{ color: 'var(--text-secondary)' }}>Request ID:</strong>
              <div className="code-font" style={{ marginTop: '2px', color: '#60a5fa' }}>{selectedLog.requestId}</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <strong style={{ color: 'var(--text-secondary)' }}>Latency:</strong>
                <div>{selectedLog.responseTimeMs} ms</div>
              </div>
              <div>
                <strong style={{ color: 'var(--text-secondary)' }}>Timestamp:</strong>
                <div>{new Date(selectedLog.requestTimestamp).toLocaleString()}</div>
              </div>
            </div>

            {selectedLog.errorCode && (
              <div>
                <strong style={{ color: 'var(--danger)' }}>Error Code:</strong>
                <div style={{ color: 'var(--danger)' }}>{selectedLog.errorCode}</div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
