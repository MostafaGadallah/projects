import React, { useState, useEffect } from "react";
import { adminApi, getErrorMessage } from "../../api/client";
import { AIUsageStats } from "../../types";
import { Cpu, Zap, ShieldAlert, CheckCircle2, Clock, RefreshCw, BarChart2 } from "lucide-react";

export const AIUsagePage: React.FC = () => {
  const [stats, setStats] = useState<AIUsageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAIUsage = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getAIUsage();
      if (res.data.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAIUsage();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
        <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
        Loading AI usage telemetry...
      </div>
    );
  }

  if (error || !stats) {
    return <div className="card" style={{ color: "#ef4444" }}>{error || "Failed to load AI usage telemetry."}</div>;
  }

  const { summary, recentInteractions } = stats;

  return (
    <div>
      <div className="card-header" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Cpu color="#6366f1" size={26} /> AI Assistant Usage & Telemetry
          </h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
            Monitor AI interactions, token usage estimates, latency performance, and escalation rates
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchAIUsage}>
          <RefreshCw size={14} /> Refresh Telemetry
        </button>
      </div>

      {/* Summary Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
            <Zap size={24} />
          </div>
          <div>
            <div className="stat-number">{summary.totalInteractions}</div>
            <div className="stat-label">Total AI Interactions</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#dcfce7", color: "#166534" }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="stat-number">{summary.successfulResponses}</div>
            <div className="stat-label">Successful Responses</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#ffe4e6", color: "#9f1239" }}>
            <ShieldAlert size={24} />
          </div>
          <div>
            <div className="stat-number">{summary.escalationsTriggered} ({summary.escalationRatePercent}%)</div>
            <div className="stat-label">Escalations Triggered</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-number">{summary.averageLatencyMs} ms</div>
            <div className="stat-label">Average Latency</div>
          </div>
        </div>
      </div>

      {/* Token Metrics Summary Card */}
      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h2 className="card-title" style={{ marginBottom: "1rem" }}>
          Estimated Token Usage & Performance
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "#f8fafc", borderRadius: "8px", textAlign: "center" }}>
            <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
              {summary.totalPromptTokens.toLocaleString()}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "#64748b" }}>Prompt Tokens</div>
          </div>

          <div style={{ padding: "1rem", backgroundColor: "#f8fafc", borderRadius: "8px", textAlign: "center" }}>
            <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
              {summary.totalResponseTokens.toLocaleString()}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "#64748b" }}>Response Tokens</div>
          </div>

          <div style={{ padding: "1rem", backgroundColor: "#f8fafc", borderRadius: "8px", textAlign: "center" }}>
            <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#4f46e5" }}>
              {(summary.totalPromptTokens + summary.totalResponseTokens).toLocaleString()}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "#64748b" }}>Combined Tokens</div>
          </div>
        </div>
      </div>

      {/* Recent AI Telemetry Table */}
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: "1rem" }}>
          Recent AI Interaction Logs
        </h2>
        {recentInteractions.length === 0 ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
            No AI interaction logs recorded yet.
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Interaction ID</th>
                  <th>Provider</th>
                  <th>Model</th>
                  <th>Tokens (Prompt/Resp)</th>
                  <th>Latency</th>
                  <th>Status</th>
                  <th>Escalated</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {recentInteractions.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontFamily: "monospace", fontSize: "0.8125rem" }}>
                      {log.id.substring(0, 8)}...
                    </td>
                    <td>
                      <span className="badge" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
                        {log.provider}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.8125rem" }}>{log.model}</td>
                    <td style={{ fontSize: "0.8125rem" }}>
                      {log.promptTokens} / {log.responseTokens}
                    </td>
                    <td style={{ fontSize: "0.8125rem", color: "#64748b" }}>{log.latencyMs} ms</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: log.success ? "#dcfce7" : "#fee2e2",
                          color: log.success ? "#166534" : "#991b1b",
                        }}
                      >
                        {log.success ? "SUCCESS" : "FAILED"}
                      </span>
                    </td>
                    <td>
                      {log.escalationTriggered ? (
                        <span className="badge" style={{ backgroundColor: "#ffe4e6", color: "#9f1239" }}>
                          YES
                        </span>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "0.8125rem" }}>NO</span>
                      )}
                    </td>
                    <td style={{ fontSize: "0.8125rem", color: "#64748b" }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
