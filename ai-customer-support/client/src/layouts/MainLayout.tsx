import React, { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { UserRole } from "../types";
import {
  LayoutDashboard,
  Ticket,
  Bot,
  BookOpen,
  Users,
  FolderKanban,
  Cpu,
  LogOut,
  User as UserIcon,
  Menu,
  X,
  PlusCircle,
} from "lucide-react";

export const MainLayout: React.FC = () => {
  const { user, logout, isCustomer, isAgent, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand-icon">
            <Bot size={22} />
          </div>
          <div>
            <div className="brand-name">Support AI</div>
            <div style={{ fontSize: "0.78rem", color: "#94a3b8" }}>Enterprise Support Platform</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {/* Customer Navigation */}
          {isCustomer && (
            <>
              <NavLink
                to="/customer"
                end
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard size={18} />
                Dashboard
              </NavLink>
              <NavLink
                to="/customer/tickets"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Ticket size={18} />
                My Tickets
              </NavLink>
              <NavLink
                to="/customer/new-ticket"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <PlusCircle size={18} />
                New Ticket
              </NavLink>
              <NavLink
                to="/ai-chat"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Bot size={18} />
                AI Support
              </NavLink>
              <NavLink
                to="/knowledge"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <BookOpen size={18} />
                Knowledge Base
              </NavLink>
            </>
          )}

          {/* Support Agent Navigation */}
          {isAgent && (
            <>
              <NavLink
                to="/agent"
                end
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard size={18} />
                Agent Dashboard
              </NavLink>
              <NavLink
                to="/agent/tickets"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Ticket size={18} />
                Ticket Queue
              </NavLink>
              <NavLink
                to="/ai-chat"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Bot size={18} />
                AI Assistant
              </NavLink>
              <NavLink
                to="/agent/knowledge"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <BookOpen size={18} />
                Manage Knowledge
              </NavLink>
            </>
          )}

          {/* Admin Navigation */}
          {isAdmin && (
            <>
              <NavLink
                to="/admin"
                end
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard size={18} />
                Admin Analytics
              </NavLink>
              <NavLink
                to="/agent/tickets"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Ticket size={18} />
                All Tickets
              </NavLink>
              <NavLink
                to="/admin/users"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Users size={18} />
                User Management
              </NavLink>
              <NavLink
                to="/admin/categories"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <FolderKanban size={18} />
                Categories
              </NavLink>
              <NavLink
                to="/agent/knowledge"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <BookOpen size={18} />
                Knowledge Base
              </NavLink>
              <NavLink
                to="/admin/ai-telemetry"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Cpu size={18} />
                AI Usage Telemetry
              </NavLink>
            </>
          )}
        </nav>

        {/* Sidebar Footer User Info */}
        <div className="sidebar-footer">
          <div className="user-profile-badge">
            <div className="user-avatar">
              {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role-tag">{user?.role}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="main-content-wrapper">
        <header className="top-header">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button
              className="btn btn-secondary btn-sm mobile-menu-btn"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="page-title">
              {isCustomer && "Customer Support Hub"}
              {isAgent && "Agent Support Operations"}
              {isAdmin && "System Administration Portal"}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <span
              className="badge"
              style={{
                backgroundColor:
                  user?.role === UserRole.ADMIN
                    ? "#fee2e2"
                    : user?.role === UserRole.AGENT
                    ? "#e0e7ff"
                    : "#dcfce7",
                color:
                  user?.role === UserRole.ADMIN
                    ? "#991b1b"
                    : user?.role === UserRole.AGENT
                    ? "#3730a3"
                    : "#166534",
              }}
            >
              {user?.role}
            </span>

            <button className="btn btn-secondary btn-sm" onClick={handleLogout} title="Logout">
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
