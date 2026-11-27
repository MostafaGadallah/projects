import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ticketsApi, getErrorMessage } from "../../api/client";
import { SupportTicket, TicketStatus, TicketPriority } from "../../types";
import {
  Ticket,
  Clock,
  AlertTriangle,
  UserCheck,
  ArrowRight,
  RefreshCw,
  ShieldAlert,
  Flame,
} from "lucide-react";

export const AgentDashboard: React.FC = () => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAgentDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ticketsApi.getTickets({ limit: 100 });
      if (res.data.success) {
        setTickets(res.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentDashboardData();
  }, []);

  const openTickets = tickets.filter(
    (t) => t.status === TicketStatus.OPEN || t.status === TicketStatus.IN_PROGRESS
  );

  const waitingCustomer = tickets.filter(
    (t) => t.status === TicketStatus.WAITING_FOR_CUSTOMER
  );

  const escalatedTickets = tickets.filter(
    (t) => t.status === TicketStatus.ESCALATED
  );

  const urgentTickets = tickets.filter(
    (t) => t.priority === TicketPriority.URGENT || t.priority === TicketPriority.HIGH
  );

  return (
    <div>
      <div className="card-header" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title">Support Agent Dashboard</h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
            Operational metrics, assigned queue, and escalation alerts
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchAgentDashboardData}>
          <RefreshCw size={14} /> Refresh Queue
        </button>
      </div>

      {/* Metrics Row */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#dbeafe", color: "#1e40af" }}>
            <Ticket size={24} />
          </div>
          <div>
            <div className="stat-number">{openTickets.length}</div>
            <div className="stat-label">Active Support Queue</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#ffe4e6", color: "#9f1239" }}>
            <ShieldAlert size={24} />
          </div>
          <div>
            <div className="stat-number">{escalatedTickets.length}</div>
            <div className="stat-label">Escalated Tickets</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
            <Flame size={24} />
          </div>
          <div>
            <div className="stat-number">{urgentTickets.length}</div>
            <div className="stat-label">High / Urgent Priority</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-number">{waitingCustomer.length}</div>
            <div className="stat-label">Waiting for Customer</div>
          </div>
        </div>
      </div>

      {/* Needs Attention Alert List */}
      {escalatedTickets.length > 0 && (
        <div className="card" style={{ borderLeft: "4px solid #ef4444" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#9f1239", fontWeight: 700, marginBottom: "0.75rem" }}>
            <AlertTriangle size={20} /> Priority Escalations Requiring Immediate Action
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Subject</th>
                  <th>Customer</th>
                  <th>Priority</th>
                  <th>Escalated Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {escalatedTickets.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{t.ticketNumber}</td>
                    <td style={{ fontWeight: 600 }}>{t.subject}</td>
                    <td>{t.customer?.name || t.customerId}</td>
                    <td>
                      <span className={`badge badge-priority-${t.priority}`}>{t.priority}</span>
                    </td>
                    <td style={{ color: "#64748b", fontSize: "0.8125rem" }}>
                      {new Date(t.updatedAt).toLocaleString()}
                    </td>
                    <td>
                      <Link to={`/agent/tickets/${t.id}`} className="btn btn-danger btn-sm">
                        Open Workspace
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Ticket Queue List */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Tickets in Queue</h2>
          <Link to="/agent/tickets" className="btn btn-secondary btn-sm">
            View All Tickets Queue <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
            <div className="spinner" style={{ margin: "0 auto 0.5rem auto" }}></div>
            Loading queue...
          </div>
        ) : error ? (
          <div style={{ color: "#ef4444", padding: "1rem" }}>{error}</div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Subject</th>
                  <th>Customer</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.slice(0, 8).map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{t.ticketNumber}</td>
                    <td>
                      <Link to={`/agent/tickets/${t.id}`} style={{ fontWeight: 600, color: "#0f172a" }}>
                        {t.subject}
                      </Link>
                    </td>
                    <td>{t.customer?.name || "Customer"}</td>
                    <td>{t.category?.name || "General"}</td>
                    <td>
                      <span className={`badge badge-priority-${t.priority}`}>{t.priority}</span>
                    </td>
                    <td>
                      <span className={`badge badge-status-${t.status}`}>
                        {t.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.8125rem", color: "#64748b" }}>
                      {t.assignedAgent ? t.assignedAgent.name : <em style={{ color: "#ef4444" }}>Unassigned</em>}
                    </td>
                    <td>
                      <Link to={`/agent/tickets/${t.id}`} className="btn btn-secondary btn-sm">
                        Handle Ticket
                      </Link>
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
