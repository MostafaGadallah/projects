import React, { useEffect, useState } from "react";
import { reminderApi } from "../../api/reminder.api";
import { Reminder } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import { Bell, Check, Trash2 } from "lucide-react";

export const ReminderList: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  const fetchReminders = async () => {
    try {
      setLoading(true);
      const res = await reminderApi.getAll({ limit: 100 });
      setReminders(res.data || []);
    } catch (err) {
      console.error("Failed to load reminders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  const handleDismiss = async (id: string) => {
    try {
      await reminderApi.dismiss(id);
      fetchReminders();
    } catch (err) {
      alert("Failed to dismiss reminder");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this reminder?")) return;
    try {
      await reminderApi.delete(id);
      fetchReminders();
    } catch (err) {
      alert("Failed to delete reminder");
    }
  };

  if (loading) return <LoadingSpinner message="Loading reminders..." />;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Reminders</h1>
        <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
          Timed alerts and follow-up reminders
        </p>
      </div>

      {reminders.length === 0 ? (
        <EmptyState title="No reminders set" description="You have no active or dismissed reminders." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {reminders.map((rem) => (
            <div key={rem.id} className="glass-panel" style={{ padding: "16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "rgba(245, 158, 11, 0.15)", color: "#fbbf24", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Bell size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-main)" }}>{rem.title}</h3>
                  <span style={{ fontSize: "0.78rem", color: "#fbbf24", fontWeight: 600 }}>
                    {new Date(rem.remindAt).toLocaleString()}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                {rem.status === "PENDING" && (
                  <button onClick={() => handleDismiss(rem.id)} className="btn btn-secondary" style={{ padding: "6px 12px" }}>
                    <Check size={14} /> Dismiss
                  </button>
                )}
                <button onClick={() => handleDelete(rem.id)} className="btn btn-danger" style={{ padding: "6px 10px" }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
