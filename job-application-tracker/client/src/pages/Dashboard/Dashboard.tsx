import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { applicationApi } from "../../api/application.api";
import { interviewApi } from "../../api/interview.api";
import { taskApi } from "../../api/task.api";
import { activityApi } from "../../api/activity.api";
import { JobApplication, Interview, Task, ActivityLog } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { Badge } from "../../components/common/Badge";
import {
  Briefcase,
  Calendar,
  CheckSquare,
  Award,
  ArrowUpRight,
  Clock,
  Plus,
  Activity as ActivityIcon,
} from "lucide-react";

export const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [appRes, intRes, taskRes, actRes] = await Promise.all([
          applicationApi.getAll({ limit: 100 }),
          interviewApi.getAll({ status: "SCHEDULED", limit: 5 }),
          taskApi.getAll({ status: "PENDING", limit: 5 }),
          activityApi.getAll({ limit: 8 }),
        ]);

        setApplications(appRes.data || []);
        setInterviews(intRes.data || []);
        setTasks(taskRes.data || []);
        setActivities(actRes.data || []);
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading dashboard overview..." />;
  }

  const totalCount = applications.length;
  const activeCount = applications.filter((a) =>
    ["APPLIED", "SCREENING", "INTERVIEW", "TECHNICAL"].includes(a.status)
  ).length;
  const interviewCount = applications.filter((a) =>
    ["INTERVIEW", "TECHNICAL"].includes(a.status)
  ).length;
  const offerCount = applications.filter((a) => a.status === "OFFER").length;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Page Header */}
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Dashboard</h1>
          <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
            Overview of your active job search progress and upcoming milestones
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <Link to="/kanban" className="btn btn-secondary">
            View Kanban Pipeline
          </Link>
          <Link to="/applications" className="btn btn-primary">
            <Plus size={16} /> New Application
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>Total Applications</span>
            <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(99, 102, 241, 0.15)", color: "#818cf8" }}>
              <Briefcase size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: "2rem", fontWeight: 800, margin: "12px 0 4px", color: "var(--text-main)" }}>{totalCount}</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Tracked applications</span>
        </div>

        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>Active Pipeline</span>
            <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(59, 130, 246, 0.15)", color: "#60a5fa" }}>
              <Clock size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: "2rem", fontWeight: 800, margin: "12px 0 4px", color: "var(--text-main)" }}>{activeCount}</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>In progress / screening</span>
        </div>

        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>In Interview Stage</span>
            <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(168, 85, 247, 0.15)", color: "#c084fc" }}>
              <Calendar size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: "2rem", fontWeight: 800, margin: "12px 0 4px", color: "var(--text-main)" }}>{interviewCount}</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Interviewing / technical</span>
        </div>

        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>Offers Received</span>
            <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(34, 197, 94, 0.15)", color: "#4ade80" }}>
              <Award size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: "2rem", fontWeight: 800, margin: "12px 0 4px", color: "#4ade80" }}>{offerCount}</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Job offers secured</span>
        </div>
      </div>

      {/* Main Grid: Left Widgets & Right Feed */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
        {/* Upcoming Interviews & Pending Tasks */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Upcoming Interviews */}
          <div className="glass-panel" style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)" }}>Upcoming Interviews</h3>
              <Link to="/interviews" style={{ fontSize: "0.82rem", color: "var(--primary-text)", fontWeight: 600, display: "flex", alignItems: "center", gap: "2px" }}>
                View All <ArrowUpRight size={14} />
              </Link>
            </div>
            {interviews.length === 0 ? (
              <p style={{ fontSize: "0.875rem", color: "var(--text-subtle)", padding: "12px 0" }}>No upcoming interviews scheduled.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {interviews.map((int) => (
                  <div key={int.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                    <div>
                      <h4 style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--text-main)" }}>{int.application?.positionTitle || "Position"}</h4>
                      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{int.application?.company?.name || "Company"}</p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#c084fc" }}>
                        {new Date(int.scheduledAt).toLocaleDateString()}
                      </span>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-subtle)" }}>{int.type}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Tasks */}
          <div className="glass-panel" style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)" }}>Pending Tasks</h3>
              <Link to="/tasks" style={{ fontSize: "0.82rem", color: "var(--primary-text)", fontWeight: 600, display: "flex", alignItems: "center", gap: "2px" }}>
                View All <ArrowUpRight size={14} />
              </Link>
            </div>
            {tasks.length === 0 ? (
              <p style={{ fontSize: "0.875rem", color: "var(--text-subtle)", padding: "12px 0" }}>No pending tasks.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {tasks.map((task) => (
                  <div key={task.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                    <span className={`priority-dot priority-${task.priority}`} />
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-main)" }}>{task.title}</h4>
                      {task.application && (
                        <p style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>{task.application.company.name}</p>
                      )}
                    </div>
                    {task.dueDate && (
                      <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{new Date(task.dueDate).toLocaleDateString()}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)", display: "flex", alignItems: "center", gap: "8px" }}>
              <ActivityIcon size={18} color="var(--primary)" /> Recent Activity
            </h3>
            <Link to="/activity" style={{ fontSize: "0.82rem", color: "var(--primary-text)", fontWeight: 600 }}>
              View History
            </Link>
          </div>

          {activities.length === 0 ? (
            <p style={{ fontSize: "0.875rem", color: "var(--text-subtle)", padding: "12px 0" }}>No recent activity records.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {activities.map((act) => (
                <div key={act.id} style={{ display: "flex", gap: "12px", paddingBottom: "12px", borderBottom: "1px solid rgba(255, 255, 255, 0.05)" }}>
                  <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--primary)", marginTop: "6px" }} />
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: "0.85rem", color: "var(--text-main)" }}>
                      <strong>{act.action.replace(/_/g, " ")}</strong>
                      {act.metadata?.positionTitle && ` - ${act.metadata.positionTitle}`}
                    </p>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)" }}>
                      {new Date(act.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
