import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ticketsApi, getErrorMessage } from "../../api/client";
import { SupportTicket, TicketStatus } from "../../types";
import {
  Ticket,
  PlusCircle,
  Bot,
  BookOpen,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

export const CustomerDashboard: React.FC = () => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomerTickets = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ticketsApi.getTickets({ limit: 10 });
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
    fetchCustomerTickets();
  }, []);

  const openTicketsCount = tickets.filter(
    (t) => t.status === TicketStatus.OPEN || t.status === TicketStatus.IN_PROGRESS
  ).length;

  const waitingCount = tickets.filter(
    (t) => t.status === TicketStatus.WAITING_FOR_CUSTOMER
  ).length;

  const resolvedCount = tickets.filter(
    (t) => t.status === TicketStatus.RESOLVED || t.status === TicketStatus.CLOSED
  ).length;

  const escalatedCount = tickets.filter(
    (t) => t.status === TicketStatus.ESCALATED
  ).length;

  return (
    <div>
      {/* Header Banner */}
      <div
        className="card"
        style={{
          background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
          color: "white",
          padding: "2rem",
          borderRadius: "16px",
          marginBottom: "1.5rem",
        }}
      >
        <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>
          How can we help you today?
        </h1>
        <p style={{ opacity: 0.9, maxWidth: "600px", fontSize: "0.9375rem" }}>
          Submit a support ticket, chat with our instant AI assistant, or explore our knowledge base for fast answers.
        </p>

        <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem", flexWrap: "wrap" }}>
          <Link to="/customer/new-ticket" className="btn" style={{ backgroundColor: "white", color: "#4f46e5" }}>
            <PlusCircle size={18} />
            Create Support Ticket
          </Link>
          <Link to="/ai-chat" className="btn" style={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }}>
            <Bot size={18} />
            Instant AI Support
          </Link>
          <Link to="/knowledge" className="btn" style={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }}>
            <BookOpen size={18} />
            Browse Knowledge Base
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#dbeafe", color: "#1e40af" }}>
            <Ticket size={24} />
          </div>
          <div>
            <div className="stat-number">{openTicketsCount}</div>
            <div className="stat-label">Active Tickets</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-number">{waitingCount}</div>
            <div className="stat-label">Awaiting Your Reply</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#dcfce7", color: "#166534" }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="stat-number">{resolvedCount}</div>
            <div className="stat-label">Resolved Tickets</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: "#ffe4e6", color: "#9f1239" }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <div className="stat-number">{escalatedCount}</div>
            <div className="stat-label">Escalated Tickets</div>
          </div>
        </div>
      </div>

      {/* Recent Tickets Section */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Support Tickets</h2>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button className="btn btn-secondary btn-sm" onClick={fetchCustomerTickets} disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} />
              Refresh
            </button>
            <Link to="/customer/tickets" className="btn btn-secondary btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {error && (
          <div style={{ color: "#ef4444", padding: "1rem", backgroundColor: "#fee2e2", borderRadius: "8px" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
            <div className="spinner" style={{ margin: "0 auto 0.5rem auto" }}></div>
            Loading support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <Ticket className="empty-state-icon" size={48} />
            <h3>No tickets found</h3>
            <p>You haven't submitted any support tickets yet.</p>
            <Link to="/customer/new-ticket" className="btn btn-primary" style={{ marginTop: "1rem" }}>
              <PlusCircle size={16} /> Submit Your First Ticket
            </Link>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.slice(0, 5).map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span style={{ fontWeight: 600, fontFamily: "monospace" }}>{t.ticketNumber}</span>
                    </td>
                    <td>
                      <Link to={`/tickets/${t.id}`} style={{ fontWeight: 600, color: "#0f172a" }}>
                        {t.subject}
                      </Link>
                    </td>
                    <td>{t.category?.name || "General"}</td>
                    <td>
                      <span className={`badge badge-priority-${t.priority}`}>{t.priority}</span>
                    </td>
                    <td>
                      <span className={`badge badge-status-${t.status}`}>
                        {t.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td style={{ color: "#64748b", fontSize: "0.8125rem" }}>
                      {new Date(t.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <Link to={`/tickets/${t.id}`} className="btn btn-secondary btn-sm">
                        View Ticket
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
