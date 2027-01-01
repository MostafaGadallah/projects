import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { ticketsApi, messagesApi, adminApi, aiApi, getErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import {
  SupportTicket,
  TicketMessage,
  TicketStatus,
  TicketPriority,
  User,
  SenderType,
  MessageType,
} from "../../types";
import {
  ArrowLeft,
  Send,
  User as UserIcon,
  Bot,
  ShieldAlert,
  CheckCircle2,
  Lock,
  RefreshCw,
  Sparkles,
  StickyNote,
  UserCheck,
  Flame,
  X,
  Copy,
} from "lucide-react";

export const AgentTicketWorkspace: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [agents, setAgents] = useState<User[]>([]);

  // Form states
  const [replyMode, setReplyMode] = useState<"public" | "internal">("public");
  const [replyContent, setReplyContent] = useState("");
  const [status, setStatus] = useState<TicketStatus>(TicketStatus.OPEN);

  // AI Assistant Drawer state
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchWorkspaceData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);

      const [ticketRes, messagesRes, agentsRes] = await Promise.all([
        ticketsApi.getTicketById(id),
        messagesApi.getMessages(id),
        // the agent list only feeds the assignment picker and lives on an
        // admin-only endpoint, so a 403 here must not blank the workspace for
        // an agent: the ticket and its thread are the page.
        adminApi
          .getUsers({ role: "AGENT" as any, limit: 100 })
          .catch(() => ({ data: { success: false, data: [] } } as any)),
      ]);

      if (ticketRes.data.success) {
        setTicket(ticketRes.data.data);
        setStatus(ticketRes.data.data.status);
      }
      if (messagesRes.data.success) {
        setMessages(messagesRes.data.data);
      }
      if (agentsRes && agentsRes.data && agentsRes.data.success) {
        setAgents(agentsRes.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!id || !ticket) return;
    try {
      setStatus(newStatus);
      await ticketsApi.updateStatus(id, { status: newStatus });
      await fetchWorkspaceData();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleAssignAgent = async (agentId: string) => {
    if (!id) return;
    try {
      if (!agentId) {
        await ticketsApi.unassignTicket(id);
      } else {
        await ticketsApi.assignTicket(id, agentId);
      }
      await fetchWorkspaceData();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !replyContent.trim()) return;

    try {
      setSubmitting(true);
      if (replyMode === "internal") {
        await messagesApi.addInternalNote(id, replyContent);
      } else {
        await messagesApi.addMessage(id, replyContent);
      }
      setReplyContent("");
      await fetchWorkspaceData();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateAiSuggestion = async () => {
    if (!ticket) return;
    try {
      setGeneratingAi(true);
      setShowAiModal(true);
      setAiSuggestion(null);

      const prompt = `As a Support Agent, suggest a professional customer reply for ticket "${ticket.subject}". Customer message: "${ticket.description}"`;
      const res = await aiApi.chat({ message: prompt, ticketId: ticket.id });

      if (res.data.success && res.data.data) {
        setAiSuggestion(res.data.data.response);
      }
    } catch (err) {
      setAiSuggestion("Failed to generate AI suggestion.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleUseAiSuggestion = () => {
    if (aiSuggestion) {
      setReplyContent(aiSuggestion);
      setShowAiModal(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
        <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
        Loading agent workspace...
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div>
        <Link to="/agent/tickets" className="btn btn-secondary btn-sm" style={{ marginBottom: "1rem" }}>
          <ArrowLeft size={16} /> Back to Queue
        </Link>
        <div className="card" style={{ color: "#c53030", padding: "1.5rem" }}>
          {error || "Ticket not found."}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <div style={{ marginBottom: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link to="/agent/tickets" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} /> Back to Ticket Queue
        </Link>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="btn btn-secondary btn-sm" onClick={handleGenerateAiSuggestion}>
            <Sparkles size={16} color="#6366f1" /> AI Reply Helper
          </button>
          <button className="btn btn-secondary btn-sm" onClick={fetchWorkspaceData}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Ticket Management Controls Bar */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "1rem", alignItems: "center" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <span style={{ fontFamily: "monospace", fontWeight: 700, fontSize: "1.125rem", color: "#4f46e5" }}>
                {ticket.ticketNumber}
              </span>
              <span className={`badge badge-status-${ticket.status}`}>{ticket.status.replace(/_/g, " ")}</span>
              <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
            </div>
            <h1 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>{ticket.subject}</h1>
            <div style={{ fontSize: "0.8125rem", color: "#64748b", marginTop: "0.25rem" }}>
              Customer: <strong>{ticket.customer?.name}</strong> ({ticket.customer?.email})
            </div>
          </div>

          {/* Status Dropdown */}
          <div className="form-group" style={{ margin: 0 }}>
            <label htmlFor="agentticketworkspace-change-status" className="form-label" style={{ fontSize: "0.75rem" }}>Change Status</label>
            <select id="agentticketworkspace-change-status"
              className="form-select"
              value={status}
              onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
            >
              <option value={TicketStatus.OPEN}>OPEN</option>
              <option value={TicketStatus.IN_PROGRESS}>IN PROGRESS</option>
              <option value={TicketStatus.WAITING_FOR_CUSTOMER}>WAITING FOR CUSTOMER</option>
              <option value={TicketStatus.RESOLVED}>RESOLVED</option>
              <option value={TicketStatus.CLOSED}>CLOSED</option>
              <option value={TicketStatus.ESCALATED}>ESCALATED</option>
            </select>
          </div>

          {/* Assign Agent Dropdown */}
          <div className="form-group" style={{ margin: 0 }}>
            <label htmlFor="agentticketworkspace-assign-agent" className="form-label" style={{ fontSize: "0.75rem" }}>Assign Agent</label>
            <select id="agentticketworkspace-assign-agent"
              className="form-select"
              value={ticket.assignedAgentId || ""}
              onChange={(e) => handleAssignAgent(e.target.value)}
            >
              <option value="">-- Unassigned --</option>
              <option value={user?.id}>Assign to Me ({user?.name})</option>
              {agents
                .filter((a) => a.id !== user?.id)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Messages Thread Container */}
      <div className="card" style={{ padding: "0" }}>
        <div
          style={{
            padding: "1rem 1.5rem",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#f8fafc",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>Ticket Communication Thread</div>
          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
            🔒 Internal notes are visually highlighted in yellow & hidden from customers
          </div>
        </div>

        <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem", minHeight: "350px" }}>
          {messages.map((msg) => {
            const isMe = msg.senderId === user?.id;
            const isInternal = msg.isInternal || msg.messageType === MessageType.INTERNAL_NOTE;
            const isAI = msg.senderType === SenderType.AI || msg.messageType === MessageType.AI_RESPONSE;
            const isSystem = msg.senderType === SenderType.SYSTEM;

            if (isSystem) {
              return (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: "center",
                    padding: "0.375rem 0.875rem",
                    backgroundColor: "#f1f5f9",
                    color: "#475569",
                    fontSize: "0.75rem",
                    borderRadius: "9999px",
                  }}
                >
                  {msg.content} • {new Date(msg.createdAt).toLocaleTimeString()}
                </div>
              );
            }

            if (isInternal) {
              return (
                <div key={msg.id} className="chat-bubble-internal" style={{ padding: "1rem 1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.375rem" }}>
                    <StickyNote size={16} /> INTERNAL NOTE (Visible to Support Staff Only) • {msg.sender?.name || "Agent"} • {new Date(msg.createdAt).toLocaleTimeString()}
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>{msg.content}</div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: msg.senderType === SenderType.CUSTOMER ? "flex-start" : "flex-end",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontSize: "0.75rem", color: "#64748b", marginBottom: "0.25rem" }}>
                  {isAI ? (
                    <>
                      <Bot size={14} color="#0369a1" /> <strong style={{ color: "#0369a1" }}>AI Support Bot</strong>
                    </>
                  ) : (
                    <>
                      <UserIcon size={14} /> <strong>{msg.sender?.name || (msg.senderType === SenderType.CUSTOMER ? "Customer" : "Agent")}</strong>
                    </>
                  )}
                  <span>• {new Date(msg.createdAt).toLocaleTimeString()}</span>
                </div>

                <div
                  className={`chat-bubble ${
                    msg.senderType === SenderType.CUSTOMER
                      ? "chat-bubble-agent"
                      : isAI
                      ? "chat-bubble-ai"
                      : "chat-bubble-customer"
                  }`}
                  style={{ whiteSpace: "pre-wrap" }}
                >
                  {msg.content}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Agent Reply Box */}
        <div style={{ padding: "1.25rem", borderTop: "1px solid #e2e8f0", backgroundColor: "#f8fafc" }}>
          {/* Mode Switcher */}
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <button
              type="button"
              className={`btn btn-sm ${replyMode === "public" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setReplyMode("public")}
            >
              Public Customer Reply
            </button>
            <button
              type="button"
              className={`btn btn-sm ${replyMode === "internal" ? "btn-warning" : "btn-secondary"}`}
              onClick={() => setReplyMode("internal")}
            >
              <StickyNote size={14} /> Add Internal Note
            </button>
          </div>

          <form onSubmit={handleSendReply}>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <textarea
                className="form-textarea"
                style={{
                  minHeight: "90px",
                  flex: 1,
                  backgroundColor: replyMode === "internal" ? "#fffbeb" : "white",
                  borderColor: replyMode === "internal" ? "#fde68a" : "#e2e8f0",
                }}
                placeholder={
                  replyMode === "internal"
                    ? "Type an internal note (visible to agents only)..."
                    : "Type a public response to customer..."
                }
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                disabled={submitting}
                required
              />
              <button
                type="submit"
                className={`btn ${replyMode === "internal" ? "btn-warning" : "btn-primary"}`}
                style={{ alignSelf: "flex-end", padding: "0.75rem 1.25rem" }}
                disabled={submitting || !replyContent.trim()}
              >
                <Send size={16} />
                {replyMode === "internal" ? "Post Internal Note" : "Send Reply"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* AI Suggestion Modal */}
      {showAiModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700 }}>
                <Sparkles size={20} color="#4f46e5" /> AI Response Suggestion Engine
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowAiModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {generatingAi ? (
                <div style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                  <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
                  Analyzing ticket context & generating response suggestion...
                </div>
              ) : (
                <div>
                  <p style={{ fontSize: "0.875rem", color: "#64748b", marginBottom: "1rem" }}>
                    AI generated the following response based on knowledge base policies. You can copy or insert it into your reply box:
                  </p>

                  <div
                    style={{
                      padding: "1rem",
                      backgroundColor: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      fontSize: "0.9375rem",
                      whiteSpace: "pre-wrap",
                      marginBottom: "1rem",
                    }}
                  >
                    {aiSuggestion}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAiModal(false)}>
                Close
              </button>
              <button
                className="btn btn-primary"
                onClick={handleUseAiSuggestion}
                disabled={generatingAi || !aiSuggestion}
              >
                <Copy size={16} /> Insert Into Reply Box
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
