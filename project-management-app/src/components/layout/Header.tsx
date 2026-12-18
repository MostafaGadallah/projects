import React from 'react';
import { Menu, Search, Bell, Sparkles } from 'lucide-react';
import { useLocation, Link } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';

export interface HeaderProps {
  onOpenMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileSidebar }) => {
  const location = useLocation();
  const { user } = useAuth();
  const userName = user?.name || 'Workspace User';

  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path.startsWith('/projects/')) {
      return [
        { label: 'Projects', path: ROUTES.PROJECTS },
        { label: 'Board View', path: '#' },
      ];
    }
    switch (path) {
      case ROUTES.DASHBOARD:
        return [{ label: 'Dashboard', path: ROUTES.DASHBOARD }];
      case ROUTES.PROJECTS:
        return [{ label: 'Projects', path: ROUTES.PROJECTS }];
      case ROUTES.PROFILE:
        return [{ label: 'Profile', path: ROUTES.PROFILE }];
      default:
        return [{ label: 'Workspace', path: ROUTES.DASHBOARD }];
    }
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header className="sticky top-0 z-30 h-16 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between transition-colors">
      {/* Left side: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden w-11 h-11 p-0 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </Button>

        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb.label}>
              {idx > 0 && <span className="text-slate-300 dark:text-slate-700">/</span>}
              <span
                className={
                  idx === breadcrumbs.length - 1
                    ? 'font-semibold text-slate-900 dark:text-slate-100'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }
              >
                {crumb.label}
              </span>
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Middle: Global Search Input Mockup */}
      <div className="hidden md:flex items-center max-w-md w-full mx-4">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search projects, tasks, or members... (Cmd + K)"
            readOnly
            className="w-full h-9 pl-9 pr-12 text-xs rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 placeholder:text-slate-400 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-xs font-mono font-semibold text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded shadow-xs">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right side Actions */}
      <div className="flex items-center gap-2">
        {/* Milestone Indicator Badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Active Session</span>
        </div>

        {/* Notifications Mockup */}
        <Button
          variant="ghost"
          size="sm"
          aria-label="Notifications"
          className="relative w-11 h-11 p-0 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white dark:ring-slate-900" />
        </Button>

        {/* Theme Toggle Button */}
        <ThemeToggle />

        {/* User Profile Quick Link */}
        <Link to={ROUTES.PROFILE} className="ml-1 w-11 h-11 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-full">
          <Avatar
            name={userName}
            src={user?.avatarUrl}
            size="sm"
          />
        </Link>
      </div>
    </header>
  );
};
