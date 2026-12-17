import React, { useState, useEffect } from "react";
import { adminApi, getErrorMessage } from "../../api/client";
import { SystemAnalytics } from "../../types";
import {
  BarChart3,
  Ticket,
  Users,
  FolderKanban,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  BookOpen,
} from "lucide-react";

export const AdminDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<SystemAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getAnalytics();
      if (res.data.success) {
        setAnalytics(res.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
        <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
        Calculating support system analytics...
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="card" style={{ color: "#c53030" }}>
        {error || "Failed to load system analytics."}
      </div>
    );
  }

  const { overview, userBreakdown, ticketsByCategory } = analytics;

  return (
    <div>
      <div className="card-header" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title">System Support Analytics</h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
            Real-time ticket volumes, resolution performance, and infrastructure statistics
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchAnalytics}>
          <RefreshCw size={14} /> Refresh Data
        </button>
      </div>

      {/* Top Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
            <Ticket size={24} />
          </div>
          <div>
            <div className="stat-number">{overview.totalTickets}</div>
            <div className="stat-label">Total Tickets Created</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#dbeafe", color: "#1e40af" }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-number">{overview.openTickets + overview.inProgressTickets}</div>
            <div className="stat-label">Active / Open Queue</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#dcfce7", color: "#166534" }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="stat-number">{overview.resolvedTickets + overview.closedTickets}</div>
            <div className="stat-label">Resolved / Closed</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#ffe4e6", color: "#9f1239" }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <div className="stat-number">{overview.escalatedTickets}</div>
            <div className="stat-label">Escalated Tickets</div>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Ticket Status Breakdown */}
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: "1rem" }}>
            Ticket Status Breakdown
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
              <span>OPEN</span>
              <strong style={{ color: "#1e40af" }}>{overview.openTickets}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
              <span>IN PROGRESS</span>
              <strong style={{ color: "#92400e" }}>{overview.inProgressTickets}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
              <span>WAITING FOR CUSTOMER</span>
              <strong style={{ color: "#3730a3" }}>{overview.waitingCustomerTickets}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
              <span>RESOLVED</span>
              <strong style={{ color: "#166534" }}>{overview.resolvedTickets}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
              <span>CLOSED</span>
              <strong style={{ color: "#475569" }}>{overview.closedTickets}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
              <span>ESCALATED</span>
              <strong style={{ color: "#9f1239" }}>{overview.escalatedTickets}</strong>
            </div>
          </div>
        </div>

        {/* User Role Distribution */}
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: "1rem" }}>
            User Account Distribution
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {userBreakdown.map((u) => (
              <div
                key={u.role}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.5rem 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <span style={{ fontWeight: 600 }}>{u.role}</span>
                <span className="badge" style={{ backgroundColor: "#f1f5f9", color: "#0f172a" }}>
                  {u.count} accounts
                </span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem" }}>
            <div style={{ flex: 1, textAlign: "center", padding: "1rem", backgroundColor: "#f8fafc", borderRadius: "8px" }}>
              <FolderKanban size={20} color="#4f46e5" style={{ marginBottom: "0.25rem" }} />
              <div style={{ fontSize: "1.25rem", fontWeight: 700 }}>{overview.totalCategories}</div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Categories</div>
            </div>
            <div style={{ flex: 1, textAlign: "center", padding: "1rem", backgroundColor: "#f8fafc", borderRadius: "8px" }}>
              <BookOpen size={20} color="#10b981" style={{ marginBottom: "0.25rem" }} />
              <div style={{ fontSize: "1.25rem", fontWeight: 700 }}>{overview.totalKnowledgeArticles}</div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Knowledge Articles</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tickets by Category */}
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <h2 className="card-title" style={{ marginBottom: "1rem" }}>
          Ticket Volume by Support Category
        </h2>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Category ID</th>
                <th>Total Tickets</th>
              </tr>
            </thead>
            <tbody>
              {ticketsByCategory.map((c) => (
                <tr key={c.categoryId}>
                  <td style={{ fontWeight: 600 }}>{c.categoryName}</td>
                  <td style={{ fontFamily: "monospace", fontSize: "0.8125rem", color: "#64748b" }}>
                    {c.categoryId}
                  </td>
                  <td>
                    <span className="badge" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
                      {c.ticketCount} tickets
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
