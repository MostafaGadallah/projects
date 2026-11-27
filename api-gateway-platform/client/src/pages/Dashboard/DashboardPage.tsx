import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectApi } from '../../api/projectApi';
import { usageApi } from '../../api/usageApi';
import { apiKeyApi } from '../../api/apiKeyApi';
import { ApiProject, ApiRequestLog } from '../../types';
import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import {
  FolderGit2,
  KeyRound,
  Activity,
  Zap,
  Gauge,
  AlertTriangle,
  Plus,
  Terminal,
  FileCode,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [projects, setProjects] = useState<ApiProject[]>([]);
  const [totalKeysCount, setTotalKeysCount] = useState(0);
  const [recentLogs, setRecentLogs] = useState<ApiRequestLog[]>([]);
  
  const [aggregateMetrics, setAggregateMetrics] = useState({
    totalRequests: 0,
    successfulRequests: 0,
    rateLimitedRequests: 0,
    averageLatencyMs: 0,
    successRate: 100,
  });

  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const projRes = await projectApi.getProjects();
      const projList = projRes.data?.projects || [];
      setProjects(projList);

      let keyCount = 0;
      let totalReqs = 0;
      let totalSuccess = 0;
      let totalRateLimited = 0;
      let totalLatencySum = 0;
      let projectsWithUsage = 0;
      let combinedLogs: ApiRequestLog[] = [];

      for (const proj of projList) {
        // Fetch keys count
        const keysRes = await apiKeyApi.getProjectApiKeys(proj.id);
        const keys = keysRes.data?.keys || [];
        keyCount += keys.length;

        // Fetch usage summary
        const usageRes = await usageApi.getProjectUsage(proj.id);
        if (usageRes.data) {
          totalReqs += usageRes.data.totalRequests;
          totalSuccess += usageRes.data.successfulRequests;
          totalRateLimited += usageRes.data.rateLimitedRequests;
          if (usageRes.data.totalRequests > 0) {
            totalLatencySum += usageRes.data.averageLatencyMs;
            projectsWithUsage++;
          }
        }

        // Fetch recent logs
        const logsRes = await usageApi.getProjectLogs({ projectId: proj.id, limit: 5 });
        if (logsRes.data?.logs) {
          combinedLogs = [...combinedLogs, ...logsRes.data.logs];
        }
      }

      setTotalKeysCount(keyCount);

      // Sort logs by timestamp descending
      combinedLogs.sort(
        (a, b) => new Date(b.requestTimestamp).getTime() - new Date(a.requestTimestamp).getTime()
      );
      setRecentLogs(combinedLogs.slice(0, 8));

      const avgLatency = projectsWithUsage > 0 ? Math.round(totalLatencySum / projectsWithUsage) : 0;
      const successRate = totalReqs > 0 ? Number(((totalSuccess / totalReqs) * 100).toFixed(1)) : 100;

      setAggregateMetrics({
        totalRequests: totalReqs,
        successfulRequests: totalSuccess,
        rateLimitedRequests: totalRateLimited,
        averageLatencyMs: avgLatency,
        successRate,
      });
    } catch (err) {
      console.error('Failed to load dashboard statistics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Developer Dashboard
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Real-time API Gateway metrics, active projects, and traffic activity
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={fetchDashboardData} className="btn btn-secondary btn-sm">
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            Refresh Data
          </button>
          <Link to="/projects" className="btn btn-primary btn-sm">
            <Plus size={16} />
            New Project
          </Link>
        </div>
      </div>

      {/* Metrics Overview Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <StatCard
          title="Active Projects"
          value={projects.length}
          subtitle="Managed applications"
          icon={FolderGit2}
          variant="blue"
        />
        <StatCard
          title="Total API Keys"
          value={totalKeysCount}
          subtitle="Active & revoked keys"
          icon={KeyRound}
          variant="purple"
        />
        <StatCard
          title="Gateway Requests"
          value={aggregateMetrics.totalRequests.toLocaleString()}
          subtitle="Total routed traffic"
          icon={Activity}
          variant="emerald"
        />
        <StatCard
          title="Success Rate"
          value={`${aggregateMetrics.successRate}%`}
          subtitle={`${aggregateMetrics.successfulRequests} successful`}
          icon={Zap}
          variant="emerald"
        />
        <StatCard
          title="Avg Latency"
          value={`${aggregateMetrics.averageLatencyMs} ms`}
          subtitle="End-to-end response time"
          icon={Gauge}
          variant="blue"
        />
        <StatCard
          title="Rate-Limited (429)"
          value={aggregateMetrics.rateLimitedRequests}
          subtitle="Policy enforced events"
          icon={AlertTriangle}
          variant="amber"
        />
      </div>

      {/* Quick Action Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, rgba(31, 41, 55, 0.9) 0%, rgba(17, 24, 39, 0.95) 100%)',
          border: '1px solid var(--accent-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '24px',
        }}
      >
        <div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Interactive Gateway Testing Console
          </h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Test live HTTP requests through your API Gateway, inspect rate limits, and verify request tracking in real time.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/console" className="btn btn-primary">
            <Terminal size={18} />
            Open Console
          </Link>
          <Link to="/api-docs" className="btn btn-secondary">
            <FileCode size={18} />
            View API Docs
          </Link>
        </div>
      </div>

      {/* Main Grid: Projects List & Recent Traffic */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Projects Overview */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              API Projects ({projects.length})
            </h3>
            <Link to="/projects" style={{ fontSize: '0.84rem', color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 500 }}>
              View All
            </Link>
          </div>

          {projects.length === 0 ? (
            <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
              No projects created yet. Create your first project to start generating API keys.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {projects.slice(0, 4).map((proj) => (
                <Link
                  key={proj.id}
                  to={`/projects/${proj.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    backgroundColor: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    textDecoration: 'none',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {proj.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {proj.description || 'No description provided'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Badge status={proj.status} label={proj.status} />
                    <ArrowRight size={16} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Traffic Activity Feed */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              Recent Gateway Activity
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Real-time logs</span>
          </div>

          {recentLogs.length === 0 ? (
            <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
              No gateway requests logged yet. Use the Testing Console to issue test requests.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    backgroundColor: 'var(--bg-primary)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                    <Badge status={log.statusCode} label={`${log.statusCode}`} />
                    <span className="code-font" style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
                      {log.method}
                    </span>
                    <span className="code-font" style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.path}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {log.responseTimeMs} ms
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
