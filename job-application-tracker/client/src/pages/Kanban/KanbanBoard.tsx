import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { applicationApi } from "../../api/application.api";
import { JobApplication, ApplicationStatus } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { Badge } from "../../components/common/Badge";
import { Building2, MapPin, DollarSign, Plus, MoveRight } from "lucide-react";

const STAGES: { key: ApplicationStatus; label: string; color: string }[] = [
  { key: "SAVED", label: "Saved", color: "#cbd5e1" },
  { key: "APPLIED", label: "Applied", color: "#60a5fa" },
  { key: "SCREENING", label: "Screening", color: "#fbbf24" },
  { key: "INTERVIEW", label: "Interview", color: "#c084fc" },
  { key: "TECHNICAL", label: "Technical", color: "#38bdf8" },
  { key: "OFFER", label: "Offer", color: "#4ade80" },
  { key: "REJECTED", label: "Rejected", color: "#f87171" },
  { key: "WITHDRAWN", label: "Withdrawn", color: "#94a3b8" },
];

export const KanbanBoard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await applicationApi.getAll({ limit: 100 });
      setApplications(res.data || []);
    } catch (err) {
      console.error("Failed to load applications for Kanban:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleStatusChange = async (appId: string, newStatus: ApplicationStatus) => {
    const previousApps = [...applications];

    // Optimistic UI update
    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: newStatus } : app))
    );

    try {
      await applicationApi.changeStatus(appId, newStatus);
    } catch (err) {
      console.error("Status transition failed:", err);
      // Revert state on error
      setApplications(previousApps);
      alert("Failed to update application status. Reverting change.");
    }
  };

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    setDraggingId(id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStage: ApplicationStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    setDraggingId(null);
    if (id) {
      handleStatusChange(id, targetStage);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading Kanban Pipeline..." />;
  }

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Application Pipeline</h1>
          <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
            Visual Kanban board. Drag and drop cards across hiring stages to trigger backend status transitions.
          </p>
        </div>
        <Link to="/applications" className="btn btn-primary">
          <Plus size={16} /> Add Application
        </Link>
      </div>

      {/* Kanban Board Layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(8, minmax(260px, 1fr))",
          gap: "14px",
          overflowX: "auto",
          paddingBottom: "16px",
          minHeight: "75vh",
        }}
      >
        {STAGES.map((stage) => {
          const stageApps = applications.filter((a) => a.status === stage.key);

          return (
            <div
              key={stage.key}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, stage.key)}
              style={{
                background: "var(--bg-sidebar)",
                border: "1px solid var(--border-color)",
                borderRadius: "var(--radius-lg)",
                display: "flex",
                flexDirection: "column",
                padding: "14px",
                gap: "12px",
              }}
            >
              {/* Column Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px solid var(--border-color)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: stage.color }} />
                  <h3 style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--text-main)" }}>{stage.label}</h3>
                </div>
                <span style={{ fontSize: "0.8rem", fontWeight: 700, background: "rgba(255, 255, 255, 0.08)", padding: "2px 8px", borderRadius: "12px", color: "var(--text-muted)" }}>
                  {stageApps.length}
                </span>
              </div>

              {/* Column Cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1, minHeight: "150px" }}>
                {stageApps.length === 0 ? (
                  <div style={{ padding: "24px 12px", textAlign: "center", color: "var(--text-subtle)", fontSize: "0.8rem", border: "1px dashed var(--border-color)", borderRadius: "var(--radius-md)" }}>
                    Drop applications here
                  </div>
                ) : (
                  stageApps.map((app) => (
                    <div
                      key={app.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, app.id)}
                      className="glass-panel"
                      style={{
                        padding: "14px",
                        cursor: "grab",
                        opacity: draggingId === app.id ? 0.4 : 1,
                        transition: "transform 0.15s, box-shadow 0.15s",
                        background: "var(--bg-card)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                        <Link to={`/applications/${app.id}`} style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-main)" }}>
                          {app.positionTitle}
                        </Link>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "8px" }}>
                        <Building2 size={14} color="var(--primary)" />
                        <span>{app.company.name}</span>
                      </div>

                      {app.location && (
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.78rem", color: "var(--text-subtle)", marginBottom: "4px" }}>
                          <MapPin size={12} />
                          <span>{app.location}</span>
                        </div>
                      )}

                      {app.salary && (
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.78rem", color: "#4ade80", marginBottom: "12px" }}>
                          <DollarSign size={12} />
                          <span>{app.salary}</span>
                        </div>
                      )}

                      {/* Quick Status Fallback Selector */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px", paddingTop: "8px", borderTop: "1px solid rgba(255, 255, 255, 0.05)" }}>
                        <select
                          className="form-select"
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                          style={{ fontSize: "0.78rem", padding: "2px 6px" }}
                        >
                          {STAGES.map((s) => (
                            <option key={s.key} value={s.key}>
                              Move to {s.label}
                            </option>
                          ))}
                        </select>

                        <Link to={`/applications/${app.id}`} style={{ color: "var(--primary-text)", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "2px", fontWeight: 600 }}>
                          Details <MoveRight size={12} />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
