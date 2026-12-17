import React, { useEffect, useState } from "react";
import { taskApi } from "../../api/task.api";
import { Task } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import { CheckSquare, CheckCircle, Clock, Trash2 } from "lucide-react";

export const TaskList: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [statusFilter, setStatusFilter] = useState("PENDING");

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await taskApi.getAll({ status: statusFilter, limit: 100 });
      setTasks(res.data || []);
    } catch (err) {
      console.error("Failed to load tasks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [statusFilter]);

  const handleComplete = async (id: string) => {
    try {
      await taskApi.complete(id);
      fetchTasks();
    } catch (err) {
      alert("Failed to complete task");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this task?")) return;
    try {
      await taskApi.delete(id);
      fetchTasks();
    } catch (err) {
      alert("Failed to delete task");
    }
  };

  if (loading) return <LoadingSpinner message="Loading task manager..." />;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Tasks & To-Dos</h1>
          <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
            Track interview preparations, coding challenges, and application follow-ups
          </p>
        </div>
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ width: "180px" }}
        >
          <option value="PENDING">Pending Tasks</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      {tasks.length === 0 ? (
        <EmptyState title="No tasks found" description={`No ${statusFilter.toLowerCase()} tasks recorded.`} />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {tasks.map((task) => (
            <div key={task.id} className="glass-panel task-row" style={{ padding: "16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1 }}>
                <span className={`priority-dot priority-${task.priority}`} />
                <div>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, textDecoration: task.status === "COMPLETED" ? "line-through" : "none", color: "var(--text-main)" }}>
                    {task.title}
                  </h3>
                  {task.application && (
                    <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "2px" }}>
                      App: {task.application.positionTitle} @ {task.application.company.name}
                    </p>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                {task.dueDate && (
                  <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Clock size={14} /> {new Date(task.dueDate).toLocaleDateString()}
                  </span>
                )}
                {task.status === "PENDING" && (
                  <button onClick={() => handleComplete(task.id)} className="btn btn-secondary" style={{ padding: "6px 12px", color: "#4ade80" }}>
                    <CheckCircle size={16} /> Complete
                  </button>
                )}
                <button onClick={() => handleDelete(task.id)} className="btn btn-danger" style={{ padding: "6px 10px" }}>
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
