import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { interviewApi } from "../../api/interview.api";
import { Interview } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import { Calendar, Video, MapPin, ExternalLink, Clock } from "lucide-react";

export const InterviewList: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [statusFilter, setStatusFilter] = useState("SCHEDULED");

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      const res = await interviewApi.getAll({ status: statusFilter, limit: 100 });
      setInterviews(res.data || []);
    } catch (err) {
      console.error("Failed to load interviews:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterviews();
  }, [statusFilter]);

  if (loading) return <LoadingSpinner message="Loading interview schedule..." />;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Interview Schedule</h1>
          <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
            Manage upcoming and past technical, HR, and screening interviews
          </p>
        </div>
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ width: "180px" }}
        >
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="RESCHEDULED">Rescheduled</option>
        </select>
      </div>

      {interviews.length === 0 ? (
        <EmptyState
          title="No interviews found"
          description={`No ${statusFilter.toLowerCase()} interviews recorded. You can schedule interviews directly from any application's detail page.`}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {interviews.map((int) => (
            <div key={int.id} className="glass-panel" style={{ padding: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
              <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "rgba(168, 85, 247, 0.15)", color: "#c084fc", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Calendar size={24} />
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)" }}>
                      {int.application?.positionTitle || "Position"}
                    </h3>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "2px 8px", borderRadius: "10px", background: "rgba(99, 102, 241, 0.15)", color: "#818cf8" }}>
                      {int.type}
                    </span>
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    {int.application?.company?.name || "Company"}
                  </p>
                  {int.notesText && <p style={{ fontSize: "0.82rem", color: "var(--text-subtle)", marginTop: "6px" }}>{int.notesText}</p>}
                </div>
              </div>

              <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" }}>
                <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#c084fc" }}>
                  {new Date(int.scheduledAt).toLocaleString()}
                </span>
                {int.duration && (
                  <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Clock size={12} /> {int.duration} mins
                  </span>
                )}
                {int.meetingUrl && (
                  <a href={int.meetingUrl} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ padding: "4px 10px", fontSize: "0.8rem", marginTop: "4px" }}>
                    Join Video Call <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
