import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { applicationApi } from "../../api/application.api";
import { interviewApi } from "../../api/interview.api";
import { taskApi } from "../../api/task.api";
import { contactApi } from "../../api/contact.api";
import { noteApi } from "../../api/note.api";
import { JobApplication, ApplicationStatus } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { Badge } from "../../components/common/Badge";
import { Modal } from "../../components/common/Modal";
import {
  Building2,
  MapPin,
  DollarSign,
  ExternalLink,
  Calendar,
  CheckSquare,
  Users,
  FileText,
  History,
  ArrowLeft,
  Plus,
} from "lucide-react";

export const ApplicationDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [app, setApp] = useState<JobApplication | null>(null);
  const [activeTab, setActiveTab] = useState<"interviews" | "tasks" | "contacts" | "notes" | "activity">("interviews");

  // Sub-entity modal states
  const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);

  // Form states
  const [interviewType, setInterviewType] = useState("VIDEO");
  const [scheduledAt, setScheduledAt] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [notesText, setNotesText] = useState("");

  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");
  const [taskDueDate, setTaskDueDate] = useState("");

  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactTitle, setContactTitle] = useState("");

  const [noteContent, setNoteContent] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const fetchAppDetail = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await applicationApi.getById(id);
      setApp(res.data);
    } catch (err) {
      console.error("Failed to load application detail:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppDetail();
  }, [id]);

  const handleStatusChange = async (newStatus: ApplicationStatus) => {
    if (!app) return;
    try {
      const updated = await applicationApi.changeStatus(app.id, newStatus);
      setApp(updated.data);
    } catch (err) {
      alert("Failed to update status");
    }
  };

  const handleAddInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app || !scheduledAt) return;
    setSubmitting(true);
    try {
      await interviewApi.create({
        applicationId: app.id,
        type: interviewType,
        scheduledAt,
        meetingUrl,
        notesText,
      });
      setIsInterviewModalOpen(false);
      fetchAppDetail();
    } catch (err) {
      alert("Failed to create interview");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app || !taskTitle) return;
    setSubmitting(true);
    try {
      await taskApi.create({
        applicationId: app.id,
        title: taskTitle,
        priority: taskPriority,
        dueDate: taskDueDate || undefined,
      });
      setIsTaskModalOpen(false);
      setTaskTitle("");
      fetchAppDetail();
    } catch (err) {
      alert("Failed to create task");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app || !contactName) return;
    setSubmitting(true);
    try {
      await contactApi.create({
        applicationId: app.id,
        companyId: app.companyId,
        name: contactName,
        email: contactEmail || undefined,
        jobTitle: contactTitle || undefined,
      });
      setIsContactModalOpen(false);
      setContactName("");
      fetchAppDetail();
    } catch (err) {
      alert("Failed to create contact");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app || !noteContent) return;
    setSubmitting(true);
    try {
      await noteApi.create({
        applicationId: app.id,
        content: noteContent,
      });
      setIsNoteModalOpen(false);
      setNoteContent("");
      fetchAppDetail();
    } catch (err) {
      alert("Failed to add note");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading application detail..." />;
  if (!app) return <div style={{ padding: "40px", color: "#f87171" }}>Application not found.</div>;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Back button */}
      <div>
        <Link to="/applications" style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "0.85rem", fontWeight: 600 }}>
          <ArrowLeft size={16} /> Back to Applications
        </Link>
      </div>

      {/* Main Banner Header */}
      <div className="glass-panel" style={{ padding: "28px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "20px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
            <h1 style={{ fontSize: "1.8rem", fontWeight: 800, color: "var(--text-main)" }}>{app.positionTitle}</h1>
            <Badge status={app.status} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap", color: "var(--text-muted)", fontSize: "0.95rem" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 600, color: "var(--text-main)" }}>
              <Building2 size={18} color="var(--primary)" /> {app.company.name}
            </span>
            {app.location && (
              <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <MapPin size={16} /> {app.location}
              </span>
            )}
            {app.salary && (
              <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "#4ade80", fontWeight: 600 }}>
                <DollarSign size={16} /> {app.salary}
              </span>
            )}
            {app.jobUrl && (
              <a href={app.jobUrl} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--primary-text)", fontWeight: 600 }}>
                View Job Posting <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>

        {/* Quick Status Change */}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" }}>
          <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)", fontWeight: 600 }}>STAGE TRANSITION</span>
          <select
            className="form-select"
            value={app.status}
            onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
            style={{ fontSize: "0.9rem", fontWeight: 700, padding: "8px 12px" }}
          >
            <option value="SAVED">Saved</option>
            <option value="APPLIED">Applied</option>
            <option value="SCREENING">Screening</option>
            <option value="INTERVIEW">Interview</option>
            <option value="TECHNICAL">Technical</option>
            <option value="OFFER">Offer</option>
            <option value="REJECTED">Rejected</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </div>
      </div>

      {/* Tabs Bar */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px" }}>
        {[
          { key: "interviews", label: "Interviews", icon: <Calendar size={16} />, count: app.interviews?.length },
          { key: "tasks", label: "Tasks", icon: <CheckSquare size={16} />, count: app.tasks?.length },
          { key: "contacts", label: "Contacts", icon: <Users size={16} />, count: app.contacts?.length },
          { key: "notes", label: "Notes", icon: <FileText size={16} />, count: app.notes?.length },
          { key: "activity", label: "Activity History", icon: <History size={16} />, count: app.activityLogs?.length },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className="btn"
            style={{
              background: activeTab === tab.key ? "var(--primary-light)" : "transparent",
              color: activeTab === tab.key ? "#ffffff" : "var(--text-muted)",
              border: activeTab === tab.key ? "1px solid var(--primary)" : "1px solid transparent",
            }}
          >
            {tab.icon} {tab.label} {tab.count !== undefined && `(${tab.count})`}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="glass-panel" style={{ padding: "24px" }}>
        {/* INTERVIEWS TAB */}
        {activeTab === "interviews" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>Scheduled Interviews</h3>
              <button onClick={() => setIsInterviewModalOpen(true)} className="btn btn-primary">
                <Plus size={16} /> Schedule Interview
              </button>
            </div>
            {app.interviews?.length === 0 ? (
              <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem" }}>No interviews scheduled for this application.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {app.interviews?.map((int) => (
                  <div key={int.id} style={{ padding: "16px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between" }}>
                    <div>
                      <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#c084fc", textTransform: "uppercase" }}>{int.type} INTERVIEW</span>
                      <h4 style={{ fontSize: "1rem", fontWeight: 700, marginTop: "4px" }}>{new Date(int.scheduledAt).toLocaleString()}</h4>
                      {int.notesText && <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "6px" }}>{int.notesText}</p>}
                    </div>
                    {int.meetingUrl && (
                      <a href={int.meetingUrl} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ height: "fit-content" }}>
                        Join Meeting <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TASKS TAB */}
        {activeTab === "tasks" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>Actionable Tasks</h3>
              <button onClick={() => setIsTaskModalOpen(true)} className="btn btn-primary">
                <Plus size={16} /> Add Task
              </button>
            </div>
            {app.tasks?.length === 0 ? (
              <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem" }}>No tasks created for this application.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {app.tasks?.map((task) => (
                  <div key={task.id} style={{ padding: "14px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", gap: "12px" }}>
                    <span className={`priority-dot priority-${task.priority}`} />
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: "0.9rem", fontWeight: 700, textDecoration: task.status === "COMPLETED" ? "line-through" : "none" }}>{task.title}</h4>
                      {task.dueDate && <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
                    </div>
                    <span style={{ fontSize: "0.8rem", fontWeight: 700, padding: "2px 8px", borderRadius: "10px", background: task.status === "COMPLETED" ? "rgba(34, 197, 94, 0.2)" : "rgba(245, 158, 11, 0.2)", color: task.status === "COMPLETED" ? "#4ade80" : "#fbbf24" }}>
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTACTS TAB */}
        {activeTab === "contacts" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>Recruiter & Referral Contacts</h3>
              <button onClick={() => setIsContactModalOpen(true)} className="btn btn-primary">
                <Plus size={16} /> Add Contact
              </button>
            </div>
            {app.contacts?.length === 0 ? (
              <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem" }}>No contacts associated with this application.</p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "14px" }}>
                {app.contacts?.map((c) => (
                  <div key={c.id} style={{ padding: "16px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                    <h4 style={{ fontSize: "0.95rem", fontWeight: 700 }}>{c.name}</h4>
                    <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{c.jobTitle || "Recruiter / Referral"}</p>
                    {c.email && <p style={{ fontSize: "0.8rem", color: "var(--primary-text)", marginTop: "8px" }}>{c.email}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOTES TAB */}
        {activeTab === "notes" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>Application Notes</h3>
              <button onClick={() => setIsNoteModalOpen(true)} className="btn btn-primary">
                <Plus size={16} /> Add Note
              </button>
            </div>
            {app.notes?.length === 0 ? (
              <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem" }}>No notes added yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {app.notes?.map((n) => (
                  <div key={n.id} style={{ padding: "14px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                    <p style={{ fontSize: "0.9rem", color: "var(--text-main)" }}>{n.content}</p>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)", marginTop: "8px", display: "block" }}>{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ACTIVITY HISTORY TAB */}
        {activeTab === "activity" && (
          <div>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "16px" }}>Application Timeline</h3>
            {app.activityLogs?.length === 0 ? (
              <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem" }}>No activity logs recorded.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {app.activityLogs?.map((act) => (
                  <div key={act.id} style={{ padding: "12px 16px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-main)" }}>{act.action.replace(/_/g, " ")}</span>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)", marginLeft: "12px" }}>{new Date(act.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal dialogs for adding sub-records */}
      <Modal isOpen={isInterviewModalOpen} onClose={() => setIsInterviewModalOpen(false)} title="Schedule Interview">
        <form onSubmit={handleAddInterview}>
          <div className="form-group">
            <label htmlFor="applicationdetail-interview-type" className="form-label">Interview Type</label>
            <select id="applicationdetail-interview-type" className="form-select" value={interviewType} onChange={(e) => setInterviewType(e.target.value)}>
              <option value="PHONE">Phone Screening</option>
              <option value="VIDEO">Video Interview</option>
              <option value="TECHNICAL">Technical Challenge</option>
              <option value="ONSITE">Onsite Interview</option>
              <option value="HR">HR Interview</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="applicationdetail-scheduled-date-time" className="form-label">Scheduled Date & Time *</label>
            <input id="applicationdetail-scheduled-date-time" type="datetime-local" className="form-input" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="applicationdetail-meeting-url" className="form-label">Meeting URL</label>
            <input id="applicationdetail-meeting-url" type="url" className="form-input" placeholder="https://meet.google.com/xyz" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="applicationdetail-notes" className="form-label">Notes</label>
            <textarea id="applicationdetail-notes" className="form-textarea" placeholder="Topics to prepare..." value={notesText} onChange={(e) => setNotesText(e.target.value)} rows={3} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }} disabled={submitting}>
            {submitting ? "Saving..." : "Schedule Interview"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title="Add Task">
        <form onSubmit={handleAddTask}>
          <div className="form-group">
            <label htmlFor="applicationdetail-task-title" className="form-label">Task Title *</label>
            <input id="applicationdetail-task-title" type="text" className="form-input" placeholder="e.g. Prepare system design architecture" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="applicationdetail-priority" className="form-label">Priority</label>
            <select id="applicationdetail-priority" className="form-select" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="applicationdetail-due-date" className="form-label">Due Date</label>
            <input id="applicationdetail-due-date" type="date" className="form-input" value={taskDueDate} onChange={(e) => setTaskDueDate(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }} disabled={submitting}>
            {submitting ? "Saving..." : "Add Task"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} title="Add Contact">
        <form onSubmit={handleAddContact}>
          <div className="form-group">
            <label htmlFor="applicationdetail-contact-name" className="form-label">Contact Name *</label>
            <input id="applicationdetail-contact-name" type="text" className="form-input" placeholder="e.g. Sarah Jenkins" value={contactName} onChange={(e) => setContactName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="applicationdetail-job-title" className="form-label">Job Title</label>
            <input id="applicationdetail-job-title" type="text" className="form-input" placeholder="e.g. Technical Recruiter" value={contactTitle} onChange={(e) => setContactTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="applicationdetail-email-address" className="form-label">Email Address</label>
            <input id="applicationdetail-email-address" type="email" className="form-input" placeholder="sarah@company.com" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }} disabled={submitting}>
            {submitting ? "Saving..." : "Add Contact"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={isNoteModalOpen} onClose={() => setIsNoteModalOpen(false)} title="Add Application Note">
        <form onSubmit={handleAddNote}>
          <div className="form-group">
            <label htmlFor="applicationdetail-note-content" className="form-label">Note Content *</label>
            <textarea id="applicationdetail-note-content" className="form-textarea" placeholder="Record interview notes or follow-up details..." value={noteContent} onChange={(e) => setNoteContent(e.target.value)} rows={4} required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }} disabled={submitting}>
            {submitting ? "Saving..." : "Save Note"}
          </button>
        </form>
      </Modal>
    </div>
  );
};
