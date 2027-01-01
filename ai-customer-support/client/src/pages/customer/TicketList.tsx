import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ticketsApi, categoriesApi, getErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { UserRole } from "../../types";
import { SupportTicket, TicketStatus, TicketPriority, Category } from "../../types";
import { Ticket, Search, Filter, PlusCircle, RefreshCw } from "lucide-react";

export const TicketList: React.FC = () => {
  // Agents and admins work a ticket in the agent workspace; customers read the
  // customer view. The list used to send everyone to the customer view, so the
  // agent workspace was unreachable from the only list that links to tickets.
  const { user } = useAuth();
  const staffView = user?.role === UserRole.AGENT || user?.role === UserRole.ADMIN;
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ticketsApi.getTickets({
        search: search || undefined,
        status: statusFilter ? (statusFilter as TicketStatus) : undefined,
        priority: priorityFilter ? (priorityFilter as TicketPriority) : undefined,
        categoryId: categoryFilter || undefined,
        limit: 50,
      });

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
    categoriesApi.getCategories().then((res) => {
      if (res.data.success) setCategories(res.data.data);
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTickets();
    }, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter, priorityFilter, categoryFilter]);

  return (
    <div>
      <div className="card-header" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title">My Support Tickets</h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
            Track and manage your open and historical support conversations
          </p>
        </div>
        <Link to="/customer/new-ticket" className="btn btn-primary">
          <PlusCircle size={18} /> New Ticket
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: "1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr auto", gap: "0.75rem" }}>
          <div style={{ position: "relative" }}>
            <Search size={18} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: "2.5rem" }}
              placeholder="Search ticket number, subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value={TicketStatus.OPEN}>OPEN</option>
            <option value={TicketStatus.IN_PROGRESS}>IN PROGRESS</option>
            <option value={TicketStatus.WAITING_FOR_CUSTOMER}>WAITING FOR CUSTOMER</option>
            <option value={TicketStatus.RESOLVED}>RESOLVED</option>
            <option value={TicketStatus.CLOSED}>CLOSED</option>
            <option value={TicketStatus.ESCALATED}>ESCALATED</option>
          </select>

          <select
            className="form-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value={TicketPriority.LOW}>LOW</option>
            <option value={TicketPriority.MEDIUM}>MEDIUM</option>
            <option value={TicketPriority.HIGH}>HIGH</option>
            <option value={TicketPriority.URGENT}>URGENT</option>
          </select>

          <select
            className="form-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button className="btn btn-secondary" onClick={fetchTickets}
            aria-label="Refresh the ticket list">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Ticket List Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
            <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
            Loading tickets...
          </div>
        ) : error ? (
          <div style={{ color: "#c53030", padding: "1rem" }}>{error}</div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <Ticket className="empty-state-icon" size={48} />
            <h3>No tickets found</h3>
            <p>Try adjusting your search filters or create a new ticket.</p>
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
                  <th>Assigned Agent</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span style={{ fontWeight: 600, fontFamily: "monospace" }}>{t.ticketNumber}</span>
                    </td>
                    <td>
                      <Link
                        to={staffView ? `/agent/tickets/${t.id}` : `/tickets/${t.id}`}
                        style={{ fontWeight: 600, color: "#0f172a" }}
                      >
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
                    <td style={{ fontSize: "0.8125rem", color: "#64748b" }}>
                      {t.assignedAgent ? t.assignedAgent.name : "Unassigned"}
                    </td>
                    <td style={{ color: "#64748b", fontSize: "0.8125rem" }}>
                      {new Date(t.updatedAt).toLocaleString()}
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
