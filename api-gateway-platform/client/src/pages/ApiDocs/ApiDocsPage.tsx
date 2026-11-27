import React from 'react';
import { CodeBlock } from '../../components/CodeBlock';
import { FileCode, ShieldCheck, Zap, AlertTriangle, Layers } from 'lucide-react';

export const ApiDocsPage: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', maxWidth: '960px' }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          API Gateway Documentation
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Complete integration guide, authentication details, rate-limiting policies, and sample code snippets
        </p>
      </div>

      {/* Overview Section */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <ShieldCheck size={22} style={{ color: 'var(--accent-primary)' }} />
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            1. Authentication & Key Security
          </h2>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '16px' }}>
          Every request through the gateway must include your project API key in the custom <code>X-API-Key</code> request header. API keys format is <code>sk_live_&lt;32-hex-chars&gt;</code>.
        </p>

        <CodeBlock code={`curl -X GET http://localhost:5000/gateway/PROJECT_ID/demo-api/products \\\n  -H "X-API-Key: sk_live_your_secret_key_here"`} />
      </div>

      {/* Gateway Endpoint Routing */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <Layers size={22} style={{ color: 'var(--accent-primary)' }} />
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            2. Gateway Routing Pattern
          </h2>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '16px' }}>
          The gateway proxy router follows the pattern: <code>/gateway/:projectId/*</code>. Sub-paths are automatically routed to internal upstream demo microservices.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
            <span className="code-font" style={{ color: 'var(--success)' }}>GET /gateway/:projectId/demo-api/products</span>
            <span style={{ color: 'var(--text-muted)' }}>Lists all products</span>
          </div>
          <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
            <span className="code-font" style={{ color: 'var(--accent-primary)' }}>POST /gateway/:projectId/demo-api/products</span>
            <span style={{ color: 'var(--text-muted)' }}>Creates new product</span>
          </div>
          <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
            <span className="code-font" style={{ color: 'var(--success)' }}>GET /gateway/:projectId/demo-api/users</span>
            <span style={{ color: 'var(--text-muted)' }}>Lists demo users</span>
          </div>
        </div>
      </div>

      {/* Rate Limit Headers */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <Zap size={22} style={{ color: 'var(--warning)' }} />
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            3. Rate Limiting Headers & Status
          </h2>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '16px' }}>
          Gateway responses automatically inject standard sliding-window rate limiting headers:
        </p>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Response Header</th>
                <th>Description</th>
                <th>Example Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="code-font" style={{ color: 'var(--accent-primary)' }}>X-RateLimit-Limit</td>
                <td>Maximum allowed requests per configured window</td>
                <td className="code-font">100</td>
              </tr>
              <tr>
                <td className="code-font" style={{ color: 'var(--accent-primary)' }}>X-RateLimit-Remaining</td>
                <td>Remaining requests allowed in current window</td>
                <td className="code-font">98</td>
              </tr>
              <tr>
                <td className="code-font" style={{ color: 'var(--accent-primary)' }}>X-RateLimit-Reset</td>
                <td>Unix timestamp (seconds) when quota resets</td>
                <td className="code-font">1774276000</td>
              </tr>
              <tr>
                <td className="code-font" style={{ color: 'var(--accent-primary)' }}>X-Request-ID</td>
                <td>Unique tracking ID generated for request logging</td>
                <td className="code-font">req_a1b2c3d4e5f67890</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Error Codes */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <AlertTriangle size={22} style={{ color: 'var(--danger)' }} />
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            4. Error Status Codes
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '4px' }}>
              <span className="badge badge-danger">401 Unauthorized</span>
              <span className="code-font" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>MISSING_API_KEY / INVALID_API_KEY</span>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Missing or invalid X-API-Key header provided, or key is revoked/expired.</p>
          </div>

          <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '4px' }}>
              <span className="badge badge-danger">403 Forbidden</span>
              <span className="code-font" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>PROJECT_MISMATCH / PROJECT_DISABLED</span>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>API key does not belong to target project, or target project is disabled.</p>
          </div>

          <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-primary)', borderRadius: '4px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '4px' }}>
              <span className="badge badge-warning">429 Too Many Requests</span>
              <span className="code-font" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>RATE_LIMIT_EXCEEDED</span>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Request quota for configured sliding window has been exceeded.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
