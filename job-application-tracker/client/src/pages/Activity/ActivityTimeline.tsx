import React, { useEffect, useState } from "react";
import { activityApi } from "../../api/activity.api";
import { ActivityLog } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import { History, Activity as ActivityIcon } from "lucide-react";

export const ActivityTimeline: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const res = await activityApi.getAll({ limit: 100 });
      setActivities(res.data || []);
    } catch (err) {
      console.error("Failed to load activity log:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  if (loading) return <LoadingSpinner message="Loading audit history timeline..." />;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Activity History Log</h1>
        <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
          Real-time audit stream of all job applications, stage transitions, interviews, and tasks
        </p>
      </div>

      {activities.length === 0 ? (
        <EmptyState title="No activity recorded" description="Actions in your job search workspace will be logged here." />
      ) : (
        <div className="glass-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
          {activities.map((act) => (
            <div key={act.id} style={{ display: "flex", gap: "16px", paddingBottom: "14px", borderBottom: "1px solid rgba(255, 255, 255, 0.05)" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "rgba(99, 102, 241, 0.15)", color: "#818cf8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <ActivityIcon size={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-main)" }}>
                    {act.action.replace(/_/g, " ")}
                  </h3>
                  <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>
                    {new Date(act.createdAt).toLocaleString()}
                  </span>
                </div>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "4px" }}>
                  Entity: <strong>{act.entityType}</strong> (ID: {act.entityId})
                </p>
                {act.application && (
                  <p style={{ fontSize: "0.82rem", color: "var(--primary-text)", marginTop: "2px", fontWeight: 600 }}>
                    {act.application.positionTitle} @ {act.application.company.name}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
