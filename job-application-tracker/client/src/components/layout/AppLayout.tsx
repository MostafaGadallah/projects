import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard,
  Kanban,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  Bell,
  Users,
  History,
  BarChart3,
  LogOut,
  Menu,
  X,
  User as UserIcon,
} from "lucide-react";

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { to: "/kanban", label: "Kanban Pipeline", icon: <Kanban size={18} /> },
    { to: "/applications", label: "Applications", icon: <Briefcase size={18} /> },
    { to: "/companies", label: "Companies", icon: <Building2 size={18} /> },
    { to: "/interviews", label: "Interviews", icon: <Calendar size={18} /> },
    { to: "/tasks", label: "Tasks", icon: <CheckSquare size={18} /> },
    { to: "/reminders", label: "Reminders", icon: <Bell size={18} /> },
    { to: "/contacts", label: "Contacts", icon: <Users size={18} /> },
    { to: "/activity", label: "Activity Log", icon: <History size={18} /> },
    { to: "/analytics", label: "Analytics", icon: <BarChart3 size={18} /> },
  ];

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "#fff" }}>
              JT
            </div>
            <div>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, letterSpacing: "-0.02em", color: "var(--text-main)" }}>TrackerPro</h2>
              <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)", fontWeight: 600 }}>JOB SEARCH MANAGEMENT</span>
            </div>
          </div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", display: "none" }}>
            <X size={20} />
          </button>
        </div>

        <nav style={{ padding: "16px 12px", display: "flex", flexDirection: "column", gap: "4px", flex: 1, overflowY: "auto" }}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              style={({ isActive }) => ({
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "10px 14px",
                minHeight: "44px",
                borderRadius: "var(--radius-md)",
                fontSize: "0.875rem",
                fontWeight: isActive ? 700 : 500,
                color: isActive ? "#ffffff" : "var(--text-muted)",
                background: isActive ? "var(--primary-light)" : "transparent",
                borderLeft: isActive ? "3px solid var(--primary)" : "3px solid transparent",
                transition: "all 0.15s ease",
              })}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User Info & Logout */}
        <div style={{ padding: "16px", borderTop: "1px solid var(--border-color)", background: "rgba(15, 23, 42, 0.4)" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#2a364f", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary-text)", flexShrink: 0 }}>
                <UserIcon size={16} />
              </div>
              <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", gap: "4px", minWidth: 0 }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-main)", whiteSpace: "nowrap" }}>
                  {user?.name || "User"}
                </span>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  aria-label="Logout"
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    cursor: "pointer",
                    width: "44px",
                    height: "44px",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "6px",
                  }}
                >
                  <LogOut size={18} />
                </button>
              </div>
            </div>
            <span style={{ paddingLeft: "42px", fontSize: "0.75rem", lineHeight: "1rem", color: "var(--text-subtle)", whiteSpace: "nowrap" }}>
              {user?.email}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-wrapper">
        <header className="navbar">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ background: "none", border: "none", color: "var(--text-main)", cursor: "pointer" }}
          >
            <Menu size={22} />
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 500 }}>
              Authenticated Workspace
            </span>
          </div>
        </header>

        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
