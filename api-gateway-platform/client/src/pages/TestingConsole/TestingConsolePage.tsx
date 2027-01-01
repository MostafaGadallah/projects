import React, { useEffect, useState } from 'react';
import { projectApi } from '../../api/projectApi';
import { apiKeyApi } from '../../api/apiKeyApi';
import { gatewayApi, GatewayTestResponse } from '../../api/gatewayApi';
import { ApiProject, ApiKey } from '../../types';
import { Badge } from '../../components/Badge';
import { CodeBlock } from '../../components/CodeBlock';
import { Terminal, Send, Zap, Activity } from 'lucide-react';

export const TestingConsolePage: React.FC = () => {
  const [projects, setProjects] = useState<ApiProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [keys, setKeys] = useState<ApiKey[]>([]);

  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [subPath, setSubPath] = useState('demo-api/products');
  const [apiKeySecret, setApiKeySecret] = useState('');
  const [jsonBody, setJsonBody] = useState('');

  const [response, setResponse] = useState<GatewayTestResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    projectApi.getProjects().then((res) => {
      const list = res.data?.projects || [];
      setProjects(list);
      if (list.length > 0) {
        setSelectedProjectId(list[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      apiKeyApi.getProjectApiKeys(selectedProjectId).then((res) => {
        const kList = res.data?.keys || [];
        setKeys(kList);
        if (kList.length > 0 && !apiKeySecret) {
          setApiKeySecret(kList[0].keyPrefix);
        }
      });
    }
  }, [selectedProjectId]);

  const handleExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !apiKeySecret) {
      alert('Please select a project and provide an API key');
      return;
    }
    setLoading(true);

    let parsedBody = undefined;
    if (method !== 'GET' && jsonBody.trim()) {
      try {
        parsedBody = JSON.parse(jsonBody);
      } catch {
        alert('Invalid JSON body format');
        setLoading(false);
        return;
      }
    }

    const res = await gatewayApi.executeGatewayRequest({
      projectId: selectedProjectId,
      subPath,
      method,
      apiKey: apiKeySecret,
      body: parsedBody,
    });

    setResponse(res);
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          API Gateway Testing Console
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Issue live HTTP requests through the API Gateway, verify key validation, rate-limiting headers, and upstream proxy responses.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Request Configuration Card */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
            Request Configuration
          </h3>

          <form onSubmit={handleExecute} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label htmlFor="testingconsolepage-select-target-project" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Select Target Project *
              </label>
              <select id="testingconsolepage-select-target-project"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="input-field"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id.substring(0, 8)}...)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="testingconsolepage-api-key-x-api-key-header" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                API Key (X-API-Key Header) *
              </label>
              <select id="testingconsolepage-api-key-x-api-key-header"
                value={apiKeySecret}
                onChange={(e) => setApiKeySecret(e.target.value)}
                className="input-field"
              >
                <option value="">-- Select project key --</option>
                {keys.map((k) => (
                  <option key={k.id} value={k.keyPrefix}>
                    {k.name} ({k.keyPrefix}••••) [{k.status}]
                  </option>
                ))}
              </select>

              <input
                type="text"
                placeholder="Or type full secret key: sk_live_..."
                value={apiKeySecret}
                onChange={(e) => setApiKeySecret(e.target.value)}
                className="input-field"
                style={{ marginTop: '8px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <div style={{ width: '120px' }}>
                <label htmlFor="testingconsolepage-method" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Method
                </label>
                <select id="testingconsolepage-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as any)}
                  className="input-field"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>

              <div style={{ flex: 1 }}>
                <label htmlFor="testingconsolepage-sub-path-endpoint" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Sub-Path Endpoint
                </label>
                <input id="testingconsolepage-sub-path-endpoint"
                  type="text"
                  value={subPath}
                  onChange={(e) => setSubPath(e.target.value)}
                  placeholder="demo-api/products"
                  className="input-field"
                />
              </div>
            </div>

            {method !== 'GET' && (
              <div>
                <label htmlFor="testingconsolepage-request-json-payload" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Request JSON Payload
                </label>
                <textarea id="testingconsolepage-request-json-payload"
                  rows={4}
                  value={jsonBody}
                  onChange={(e) => setJsonBody(e.target.value)}
                  placeholder='{ "name": "Gateway IoT Monitor", "price": 79.99, "category": "Hardware", "stock": 40 }'
                  className="input-field code-font"
                />
              </div>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary" style={{ height: '42px' }}>
              <Send size={18} />
              {loading ? 'Sending Gateway Request...' : 'Send Gateway Request'}
            </button>
          </form>
        </div>

        {/* Live Response Panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Response & Gateway Headers
          </h3>

          {!response ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Configure your endpoint parameters and click "Send Gateway Request" to inspect live status and response payload.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Badge status={response.status} label={`${response.status} ${response.statusText}`} />
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{response.responseTimeMs} ms</span>
                </div>
                {response.requestId && (
                  <span className="code-font" style={{ fontSize: '0.78rem', color: 'var(--accent-text)' }}>
                    ID: {response.requestId}
                  </span>
                )}
              </div>

              {/* Rate Limit Breakdown */}
              {(response.rateLimitLimit || response.rateLimitRemaining) && (
                <div style={{ display: 'flex', gap: '16px', fontSize: '0.8rem', backgroundColor: 'var(--accent-light)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)', fontWeight: 500 }}>
                  <span>Rate Limit: {response.rateLimitLimit}</span>
                  <span>Remaining: {response.rateLimitRemaining}</span>
                  <span>Reset: {response.rateLimitReset}s</span>
                </div>
              )}

              <div>
                <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Response Body Payload
                </span>
                <div style={{ marginTop: '6px' }}>
                  <CodeBlock code={JSON.stringify(response.data, null, 2)} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
