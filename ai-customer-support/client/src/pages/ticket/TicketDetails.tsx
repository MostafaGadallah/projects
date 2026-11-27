import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { ticketsApi, messagesApi, getErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import {
  SupportTicket,
  TicketMessage,
  TicketStatus,
  UserRole,
  SenderType,
  MessageType,
} from "../../types";
import {
  ArrowLeft,
  Send,
  User,
  Bot,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Lock,
  AlertTriangle,
  RefreshCw,
  Sparkles,
} from "lucide-react";

export const TicketDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isCustomer } = useAuth();

  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [replyContent, setReplyContent] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchTicketData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);

      const [ticketRes, messagesRes] = await Promise.all([
        ticketsApi.getTicketById(id),
        messagesApi.getMessages(id),
      ]);

      if (ticketRes.data.success) {
        setTicket(ticketRes.data.data);
      }
      if (messagesRes.data.success) {
        setMessages(messagesRes.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketData();
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !replyContent.trim()) return;

    try {
      setSubmitting(true);
      const res = await messagesApi.addMessage(id, replyContent);
      if (res.data.success) {
        setReplyContent("");
        await fetchTicketData();
      }
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveTicket = async () => {
    if (!id || !ticket) return;
    if (!window.confirm("Are you sure you want to mark this ticket as resolved?")) return;

    try {
      await ticketsApi.resolveTicket(id, "Resolved by customer");
      await fetchTicketData();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
        <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
        Loading ticket conversation...
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div>
        <Link to="/customer/tickets" className="btn btn-secondary btn-sm" style={{ marginBottom: "1rem" }}>
          <ArrowLeft size={16} /> Back to Tickets
        </Link>
        <div className="card" style={{ color: "#ef4444", padding: "1.5rem" }}>
          {error || "Ticket not found or access denied."}
        </div>
      </div>
    );
  }

  const isClosedOrResolved =
    ticket.status === TicketStatus.CLOSED || ticket.status === TicketStatus.RESOLVED;

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
      <div style={{ marginBottom: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link to={isCustomer ? "/customer/tickets" : "/agent/tickets"} className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} /> Back to Tickets
        </Link>
        <button className="btn btn-secondary btn-sm" onClick={fetchTicketData}>
          <RefreshCw size={14} /> Refresh Thread
        </button>
      </div>

      {/* Ticket Header Card */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.25rem" }}>
              <span style={{ fontFamily: "monospace", fontWeight: 700, fontSize: "1.125rem", color: "#4f46e5" }}>
                {ticket.ticketNumber}
              </span>
              <span className={`badge badge-status-${ticket.status}`}>
                {ticket.status.replace(/_/g, " ")}
              </span>
              <span className={`badge badge-priority-${ticket.priority}`}>{ticket.priority}</span>
            </div>
            <h1 style={{ fontSize: "1.375rem", fontWeight: 700, color: "#0f172a" }}>{ticket.subject}</h1>
            <div style={{ fontSize: "0.8125rem", color: "#64748b", marginTop: "0.375rem" }}>
              Category: <strong>{ticket.category?.name || "General"}</strong> • Created: {new Date(ticket.createdAt).toLocaleString()}
            </div>
          </div>

          {isCustomer && !isClosedOrResolved && (
            <button className="btn btn-secondary btn-sm" onClick={handleResolveTicket}>
              <CheckCircle2 size={16} color="#166534" />
              Mark as Resolved
            </button>
          )}
        </div>

        {ticket.status === TicketStatus.ESCALATED && (
          <div
            style={{
              marginTop: "1rem",
              padding: "0.75rem 1rem",
              backgroundColor: "#ffe4e6",
              border: "1px solid #fecdd3",
              borderRadius: "8px",
              color: "#9f1239",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              fontSize: "0.875rem",
            }}
          >
            <ShieldAlert size={20} />
            <div>
              <strong>Escalated to Senior Support Team:</strong> A dedicated support agent is reviewing your ticket and will reply shortly.
            </div>
          </div>
        )}
      </div>

      {/* Messages Thread Container */}
      <div className="card" style={{ padding: "0" }}>
        <div
          style={{
            padding: "1rem 1.5rem",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#f8fafc",
            fontWeight: 600,
            fontSize: "0.9375rem",
          }}
        >
          Conversation History
        </div>

        <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem", minHeight: "300px" }}>
          {messages.map((msg) => {
            const isMe = msg.senderId === user?.id;
            const isAI = msg.senderType === SenderType.AI || msg.messageType === MessageType.AI_RESPONSE;
            const isSystem = msg.senderType === SenderType.SYSTEM || msg.messageType === MessageType.SYSTEM_EVENT;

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
                    textAlign: "center",
                  }}
                >
                  {msg.content} • {new Date(msg.createdAt).toLocaleTimeString()}
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: isMe ? "flex-end" : "flex-start",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.375rem",
                    fontSize: "0.75rem",
                    color: "#64748b",
                    marginBottom: "0.25rem",
                  }}
                >
                  {isAI ? (
                    <>
                      <Bot size={14} color="#0284c7" />
                      <strong style={{ color: "#0284c7" }}>AI Assistant</strong>
                    </>
                  ) : (
                    <>
                      <User size={14} />
                      <strong>{msg.sender?.name || (isMe ? "You" : "Support Agent")}</strong>
                    </>
                  )}
                  <span>• {new Date(msg.createdAt).toLocaleTimeString()}</span>
                </div>

                <div
                  className={`chat-bubble ${
                    isMe
                      ? "chat-bubble-customer"
                      : isAI
                      ? "chat-bubble-ai"
                      : "chat-bubble-agent"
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

        {/* Reply Box */}
        <div style={{ padding: "1.25rem", borderTop: "1px solid #e2e8f0", backgroundColor: "#f8fafc" }}>
          {isClosedOrResolved ? (
            <div style={{ textAlign: "center", color: "#64748b", fontSize: "0.875rem" }}>
              <Lock size={16} style={{ display: "inline", marginRight: "0.375rem" }} />
              This ticket is resolved/closed. Replies are currently disabled.
            </div>
          ) : (
            <form onSubmit={handleSendReply}>
              <div style={{ display: "flex", gap: "0.75rem" }}>
                <textarea
                  className="form-textarea"
                  style={{ minHeight: "80px", flex: 1 }}
                  placeholder="Type your response here..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  disabled={submitting}
                  required
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ alignSelf: "flex-end", padding: "0.75rem 1.25rem" }}
                  disabled={submitting || !replyContent.trim()}
                >
                  <Send size={16} /> Send
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
