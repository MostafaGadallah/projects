import React from "react";
import { FolderOpen } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  icon,
}) => {
  return (
    <div
      className="glass-panel"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px",
        textAlign: "center",
        gap: "12px",
      }}
    >
      <div style={{ color: "var(--text-subtle)", marginBottom: "4px" }}>
        {icon || <FolderOpen size={48} />}
      </div>
      <h4 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>{title}</h4>
      <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", maxWidth: "380px" }}>{description}</p>
      {action && (
        <button onClick={action.onClick} className="btn btn-primary" style={{ marginTop: "12px" }}>
          {action.label}
        </button>
      )}
    </div>
  );
};
