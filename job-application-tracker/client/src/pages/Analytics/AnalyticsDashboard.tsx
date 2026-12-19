import React, { useEffect, useState } from "react";
import { analyticsApi } from "../../api/analytics.api";
import { AnalyticsSummary, ApplicationStatus } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { BarChart3, TrendingUp, Award, Percent, CalendarClock, ListTodo, Bell } from "lucide-react";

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

export const AnalyticsDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await analyticsApi.getSummary();
        setSummary(res.data);
      } catch (err) {
        console.error("Failed to load analytics data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) return <LoadingSpinner message="Calculating search analytics..." />;

  if (!summary) {
    return (
      <div className="glass-panel" style={{ padding: "24px" }}>
        <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem" }}>
          Analytics are unavailable right now. Reload the page to try again.
        </p>
      </div>
    );
  }

  const total = summary.totals.applications;
  const responseRate = summary.rates.responseRate;
  const offerRate = summary.rates.offerRate;
  const respondedCount =
    summary.byStatus.SCREENING +
    summary.byStatus.INTERVIEW +
    summary.byStatus.TECHNICAL +
    summary.byStatus.OFFER;

  const workload = [
    {
      key: "interviews",
      label: "Upcoming interviews",
      value: summary.workload.upcomingInterviews,
      icon: <CalendarClock size={18} />,
    },
    {
      key: "tasks",
      label: "Open tasks",
      value: summary.workload.openTasks,
      hint: summary.workload.overdueTasks > 0 ? `${summary.workload.overdueTasks} overdue` : undefined,
      icon: <ListTodo size={18} />,
    },
    {
      key: "reminders",
      label: "Pending reminders",
      value: summary.workload.pendingReminders,
      icon: <Bell size={18} />,
    },
  ];

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Job Search Analytics</h1>
        <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
          Conversion metrics, response rates, and pipeline stage distribution
        </p>
      </div>

      {/* Metric Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>Response Rate</span>
            <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(99, 102, 241, 0.15)", color: "#818cf8" }}>
              <Percent size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "12px 0 4px", color: "var(--text-main)" }}>{responseRate}%</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Progressed past Applied stage</span>
        </div>

        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>Offer Conversion Rate</span>
            <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(34, 197, 94, 0.15)", color: "#4ade80" }}>
              <Award size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "12px 0 4px", color: "#4ade80" }}>{offerRate}%</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Offers vs total applications</span>
        </div>

        <div className="glass-panel" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>Active Responses</span>
            <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(168, 85, 247, 0.15)", color: "#c084fc" }}>
              <TrendingUp size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "12px 0 4px", color: "var(--text-main)" }}>{respondedCount}</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Screenings & interviews</span>
        </div>
      </div>

      {/* Work still open */}
      <div className="glass-panel" style={{ padding: "20px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
          {workload.map((item) => (
            <div key={item.key} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ padding: "8px", borderRadius: "10px", background: "rgba(148, 163, 184, 0.12)", color: "var(--text-muted)" }}>
                {item.icon}
              </div>
              <div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-main)", lineHeight: 1.1 }}>{item.value}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  {item.label}
                  {item.hint ? <span style={{ color: "#f87171", fontWeight: 600 }}> · {item.hint}</span> : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stage Distribution Breakdown Bar */}
      <div className="glass-panel" style={{ padding: "24px" }}>
        <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
          <BarChart3 size={20} color="var(--primary)" /> Pipeline Funnel Distribution
        </h3>

        {total === 0 ? (
          <p style={{ color: "var(--text-subtle)", fontSize: "0.9rem" }}>No application data available for analytics.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Visual Bar */}
            <div style={{ height: "20px", borderRadius: "10px", overflow: "hidden", display: "flex", background: "rgba(255, 255, 255, 0.05)" }}>
              {STAGES.map((s) => {
                const count = summary.byStatus[s.key];
                const pct = (count / total) * 100;
                if (pct === 0) return null;
                return (
                  <div
                    key={s.key}
                    style={{ width: `${pct}%`, background: s.color }}
                    title={`${s.label}: ${count} (${Math.round(pct)}%)`}
                  />
                );
              })}
            </div>

            {/* Stage Grid Legend */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "12px", marginTop: "12px" }}>
              {STAGES.map((s) => {
                const count = summary.byStatus[s.key];
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={s.key} style={{ padding: "12px", background: "rgba(15, 23, 42, 0.5)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: s.color }} />
                      <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-main)" }}>{s.label}</span>
                    </div>
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-muted)" }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
