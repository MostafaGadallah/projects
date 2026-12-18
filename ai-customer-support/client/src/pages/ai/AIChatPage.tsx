import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { aiApi, getErrorMessage } from "../../api/client";
import { AIChatResponse } from "../../types";
import {
  Bot,
  User,
  Send,
  Sparkles,
  ShieldAlert,
  PlusCircle,
  BookOpen,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  confidence?: number;
  shouldEscalate?: boolean;
  escalationReason?: string;
  timestamp: string;
}

export const AIChatPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Hello! I am your AI Support Assistant. How can I help you today? You can ask me about password resets, refund policies, billing, or general inquiries.",
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = inputMessage.trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      const res = await aiApi.chat({ message: query });
      if (res.data.success && res.data.data) {
        const aiData: AIChatResponse = res.data.data;
        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: "ai",
          text: aiData.response,
          confidence: aiData.confidence,
          shouldEscalate: aiData.shouldEscalate,
          escalationReason: aiData.escalationReason,
          timestamp: new Date().toLocaleTimeString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      }
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: "ai",
        text: "I am having trouble connecting to the support system. Please try again or create a support ticket.",
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetClick = (presetText: string) => {
    setInputMessage(presetText);
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Bot color="#4f46e5" size={28} /> Instant AI Support Assistant
        </h1>
        <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
          Get instant, 24/7 automated answers backed by our official knowledge base
        </p>
      </div>

      {/* Suggested Questions Bar */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          overflowX: "auto",
          marginBottom: "1rem",
          paddingBottom: "0.25rem",
        }}
      >
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handlePresetClick("How do I reset my account password?")}
        >
          <HelpCircle size={14} /> How do I reset my password?
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handlePresetClick("What is your refund policy?")}
        >
          <HelpCircle size={14} /> What is your refund policy?
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handlePresetClick("I need to speak to a human support agent")}
        >
          <ShieldAlert size={14} /> Speak to human support
        </button>
      </div>

      {/* Chat Container */}
      <div className="card" style={{ padding: 0, height: "600px", display: "flex", flexDirection: "column" }}>
        <div
          style={{
            padding: "1rem 1.5rem",
            backgroundColor: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", fontWeight: 600 }}>
            <Sparkles size={16} color="#4f46e5" />
            AI RAG Assistant Engine Active
          </div>
          <span className="badge" style={{ backgroundColor: "#dcfce7", color: "#166534" }}>
            Online 24/7
          </span>
        </div>

        {/* Message Thread */}
        <div style={{ flex: 1, padding: "1.5rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: isUser ? "flex-end" : "flex-start",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontSize: "0.75rem", color: "#64748b", marginBottom: "0.25rem" }}>
                  {isUser ? (
                    <>
                      <User size={14} /> <strong>You</strong>
                    </>
                  ) : (
                    <>
                      <Bot size={14} color="#0369a1" /> <strong style={{ color: "#0369a1" }}>AI Assistant</strong>
                    </>
                  )}
                  <span>• {msg.timestamp}</span>

                  {!isUser && msg.confidence !== undefined && (
                    <span
                      style={{
                        marginLeft: "0.5rem",
                        fontSize: "0.7rem",
                        padding: "0.1rem 0.4rem",
                        borderRadius: "4px",
                        backgroundColor: msg.confidence > 0.8 ? "#dcfce7" : "#fef3c7",
                        color: msg.confidence > 0.8 ? "#166534" : "#92400e",
                      }}
                    >
                      {Math.round(msg.confidence * 100)}% Match
                    </span>
                  )}
                </div>

                <div
                  className={`chat-bubble ${isUser ? "chat-bubble-customer" : "chat-bubble-ai"}`}
                  style={{ whiteSpace: "pre-wrap" }}
                >
                  {msg.text}
                </div>

                {/* Escalation Prompt Banner */}
                {msg.shouldEscalate && (
                  <div
                    style={{
                      marginTop: "0.5rem",
                      padding: "0.75rem 1rem",
                      backgroundColor: "#fff1f2",
                      border: "1px solid #fecdd3",
                      borderRadius: "8px",
                      maxWidth: "80%",
                      fontSize: "0.8125rem",
                      color: "#9f1239",
                    }}
                  >
                    <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: "0.375rem", marginBottom: "0.25rem" }}>
                      <ShieldAlert size={16} /> Human Assistance Recommended
                    </div>
                    {msg.escalationReason || "This inquiry requires human authorization or support."}
                    <div style={{ marginTop: "0.5rem" }}>
                      <Link to="/customer/new-ticket" className="btn btn-danger btn-sm">
                        <PlusCircle size={14} /> Submit Support Ticket
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: "0.5rem", color: "#64748b", fontSize: "0.875rem" }}>
              <div className="spinner" style={{ width: "18px", height: "18px" }}></div>
              AI is searching knowledge base & generating response...
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSend} style={{ padding: "1rem", borderTop: "1px solid #e2e8f0", backgroundColor: "#f8fafc" }}>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <input
              type="text"
              className="form-input"
              placeholder="Ask a question about your account, billing, or policies..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !inputMessage.trim()}>
              <Send size={16} /> Ask AI
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
