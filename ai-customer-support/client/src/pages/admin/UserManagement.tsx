import React, { useState, useEffect } from "react";
import { adminApi, getErrorMessage } from "../../api/client";
import { User, UserRole, UserStatus } from "../../types";
import { Users, Search, RefreshCw, Shield, UserCheck, AlertTriangle } from "lucide-react";

export const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getUsers({
        search: search || undefined,
        role: roleFilter ? (roleFilter as UserRole) : undefined,
        limit: 100,
      });
      if (res.data.success) {
        setUsers(res.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleStatusToggle = async (userItem: User) => {
    const newStatus = userItem.status === UserStatus.ACTIVE ? UserStatus.SUSPENDED : UserStatus.ACTIVE;
    if (!window.confirm(`Are you sure you want to change ${userItem.name}'s status to ${newStatus}?`)) return;

    try {
      await adminApi.updateUserStatus(userItem.id, newStatus);
      await fetchUsers();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      await adminApi.updateUserRole(userId, newRole);
      await fetchUsers();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title">User Management & Permissions</h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
            View system users, change account status, and assign support roles
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchUsers}>
          <RefreshCw size={14} /> Refresh Users
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: "1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "3fr 1fr auto", gap: "0.75rem" }}>
          <div style={{ position: "relative" }}>
            <Search size={18} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: "2.5rem" }}
              placeholder="Search user name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value={UserRole.CUSTOMER}>CUSTOMER</option>
            <option value={UserRole.AGENT}>AGENT</option>
            <option value={UserRole.ADMIN}>ADMIN</option>
          </select>

          <button className="btn btn-secondary" onClick={fetchUsers} aria-label="Refresh the user list">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
            <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
            Loading user list...
          </div>
        ) : error ? (
          <div style={{ color: "#c53030", padding: "1rem" }}>{error}</div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>User Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        className="form-select"
                        style={{ padding: "0.25rem 0.5rem", fontSize: "0.8125rem", width: "auto" }}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      >
                        <option value={UserRole.CUSTOMER}>CUSTOMER</option>
                        <option value={UserRole.AGENT}>AGENT</option>
                        <option value={UserRole.ADMIN}>ADMIN</option>
                      </select>
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: u.status === UserStatus.ACTIVE ? "#dcfce7" : "#fee2e2",
                          color: u.status === UserStatus.ACTIVE ? "#166534" : "#991b1b",
                        }}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.8125rem", color: "#64748b" }}>
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "N/A"}
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${u.status === UserStatus.ACTIVE ? "btn-secondary" : "btn-warning"}`}
                        onClick={() => handleStatusToggle(u)}
                      >
                        {u.status === UserStatus.ACTIVE ? "Suspend Account" : "Activate Account"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
