import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  KanbanSquare,
  LayoutDashboard,
  FolderKanban,
  User,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { ROUTES, APP_NAME } from '@/constants';
import { RECENT_PROJECTS_MOCK } from '@/constants/mockData';
import { useAuth } from '@/hooks/useAuth';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  isCollapsed,
  onCloseMobile,
  onToggleCollapse,
}) => {
  const location = useLocation();

  const mainNavItems = [
    { label: 'Dashboard', path: ROUTES.DASHBOARD, icon: LayoutDashboard },
    { label: 'Projects', path: ROUTES.PROJECTS, icon: FolderKanban },
    { label: 'Profile', path: ROUTES.PROFILE, icon: User },
  ];

  const { user, logout } = useAuth();
  const userName = user?.name || 'Workspace User';
  const userEmail = user?.email || 'user@example.com';
  const userRole = user?.role || 'member';

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 z-50 h-screen flex flex-col bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300 select-none shrink-0',
          isCollapsed ? 'w-20' : 'w-64',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          <NavLink
            to={ROUTES.DASHBOARD}
            onClick={onCloseMobile}
            className="flex items-center gap-3 font-semibold text-white focus:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
              <KanbanSquare className="w-5 h-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="text-base font-bold tracking-tight text-white leading-none">
                  {APP_NAME}
                </span>
                <span className="text-xs uppercase font-semibold tracking-wider text-blue-400 mt-1">
                  Enterprise
                </span>
              </div>
            )}
          </NavLink>

          {/* Desktop Collapse Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex w-11 h-11 p-0 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        </div>

        {/* Main Navigation List */}
        <div className="flex-1 py-4 px-3 flex flex-col gap-6 overflow-y-auto">
          {/* Main Navigation */}
          <div className="flex flex-col gap-1">
            {!isCollapsed && (
              <span className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Main Menu
              </span>
            )}
            {mainNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onCloseMobile}
                  className={cn(
                    'flex items-center gap-3 px-3 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-all group relative',
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  )}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon
                    className={cn(
                      'w-5 h-5 shrink-0 transition-colors',
                      isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                    )}
                  />
                  {!isCollapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </div>

          {/* Quick Access Projects */}
          {!isCollapsed && (
            <div className="flex flex-col gap-1 pt-2 border-t border-slate-800/60">
              <div className="px-3 flex items-center justify-between mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recent Projects
                </span>
                <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                  {RECENT_PROJECTS_MOCK.length}
                </span>
              </div>
              {RECENT_PROJECTS_MOCK.map((project) => (
                <NavLink
                  key={project.id}
                  to={ROUTES.PROJECT_DETAIL(project.id)}
                  onClick={onCloseMobile}
                  className="flex items-center justify-between px-3 min-h-[44px] py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
                    <span className="truncate">{project.name}</span>
                  </div>
                  <span className="text-xs text-slate-500 uppercase font-mono">{project.key}</span>
                </NavLink>
              ))}
            </div>
          )}

          {/* Active Workspaces Badge */}
          {!isCollapsed && (
            <div className="mt-auto p-3.5 rounded-xl bg-gradient-to-b from-slate-800/80 to-slate-800/40 border border-slate-700/50">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 mb-1">
                <Sparkles className="w-4 h-4" />
                <span>Enterprise Workspace</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Project management & interactive Kanban board view engine active.
              </p>
            </div>
          )}
        </div>

        {/* User Profile & Logout Footer */}
        <div className="p-3 border-t border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              name={userName}
              src={user?.avatarUrl}
              size="sm"
              status="online"
            />
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-white truncate leading-tight">
                  {userName}
                </span>
                <span className="text-xs text-slate-400 truncate">
                  {userEmail}
                </span>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <div className="flex items-center gap-1">
              <Badge variant="primary" size="sm" className="bg-blue-900/50 text-blue-300 border-blue-700/50 capitalize">
                {userRole}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                title="Log out"
                aria-label="Log out"
                className="w-11 h-11 p-0 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-md"
              >
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
