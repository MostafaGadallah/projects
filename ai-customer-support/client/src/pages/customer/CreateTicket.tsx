import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ticketsApi, categoriesApi, getErrorMessage } from "../../api/client";
import { Category, TicketPriority } from "../../types";
import { PlusCircle, ArrowLeft, AlertCircle, CheckCircle2 } from "lucide-react";

export const CreateTicket: React.FC = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState<TicketPriority>(TicketPriority.MEDIUM);

  const [loadingCats, setLoadingCats] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        setLoadingCats(true);
        const res = await categoriesApi.getCategories(true);
        if (res.data.success) {
          setCategories(res.data.data);
          if (res.data.data.length > 0) {
            setCategoryId(res.data.data[0].id);
          }
        }
      } catch (err) {
        setError("Failed to load categories. Please try again.");
      } finally {
        setLoadingCats(false);
      }
    };
    loadCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim() || !categoryId) {
      setError("Please complete all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const res = await ticketsApi.createTicket({
        subject,
        description,
        categoryId,
        priority,
      });

      if (res.data.success && res.data.data) {
        navigate(`/tickets/${res.data.data.id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <Link to="/customer" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h1 className="card-title" style={{ fontSize: "1.25rem" }}>
              Create New Support Ticket
            </h1>
            <p style={{ fontSize: "0.875rem", color: "#64748b", marginTop: "0.25rem" }}>
              Provide details about your issue so our AI and support agents can assist you promptly.
            </p>
          </div>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: "#fee2e2",
              color: "#991b1b",
              padding: "0.75rem 1rem",
              borderRadius: "8px",
              marginBottom: "1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontSize: "0.875rem",
            }}
          >
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="form-group">
              <label htmlFor="createticket-support-category" className="form-label">Support Category *</label>
              <select id="createticket-support-category"
                className="form-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={loadingCats || submitting}
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="createticket-priority" className="form-label">Priority</label>
              <select id="createticket-priority"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                disabled={submitting}
              >
                <option value={TicketPriority.LOW}>Low</option>
                <option value={TicketPriority.MEDIUM}>Medium</option>
                <option value={TicketPriority.HIGH}>High</option>
                <option value={TicketPriority.URGENT}>Urgent</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="createticket-subject-issue-summary" className="form-label">Subject / Issue Summary *</label>
            <input id="createticket-subject-issue-summary"
              type="text"
              className="form-input"
              placeholder="e.g. Unable to process payment or reset password"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="createticket-detailed-description" className="form-label">Detailed Description *</label>
            <textarea id="createticket-detailed-description"
              className="form-textarea"
              placeholder="Please describe what happened, steps to reproduce, or any error messages received..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              disabled={submitting}
              required
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.5rem" }}>
            <Link to="/customer" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting || loadingCats}>
              <PlusCircle size={18} />
              {submitting ? "Submitting Ticket..." : "Submit Support Ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
