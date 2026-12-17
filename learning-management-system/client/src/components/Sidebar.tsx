import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Compass, BookCheck, FolderPlus, PlusCircle, Users, Layers } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <aside className="sidebar">
      {/* Student Links */}
      {user.role === 'STUDENT' && (
        <>
          <div className="sidebar-label" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dark)', padding: '0.5rem 1rem', textTransform: 'uppercase' }}>
            Student Area
          </div>
          <NavLink to="/student" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/courses" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Compass size={18} />
            <span>Course Catalog</span>
          </NavLink>
          <NavLink to="/student/enrollments" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <BookCheck size={18} />
            <span>My Enrolled Courses</span>
          </NavLink>
        </>
      )}

      {/* Instructor Links */}
      {user.role === 'INSTRUCTOR' && (
        <>
          <div className="sidebar-label" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dark)', padding: '0.5rem 1rem', textTransform: 'uppercase' }}>
            Instructor Console
          </div>
          <NavLink to="/instructor" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/instructor/courses" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <FolderPlus size={18} />
            <span>My Courses</span>
          </NavLink>
          <NavLink to="/instructor/courses/new" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <PlusCircle size={18} />
            <span>Create New Course</span>
          </NavLink>
        </>
      )}

      {/* Admin Links */}
      {user.role === 'ADMIN' && (
        <>
          <div className="sidebar-label" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dark)', padding: '0.5rem 1rem', textTransform: 'uppercase' }}>
            Administration
          </div>
          <NavLink to="/admin" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} />
            <span>Admin Overview</span>
          </NavLink>
          <NavLink to="/admin/categories" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Layers size={18} />
            <span>Categories</span>
          </NavLink>
          <NavLink to="/admin/users" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Users size={18} />
            <span>User Management</span>
          </NavLink>
        </>
      )}
    </aside>
  );
};
