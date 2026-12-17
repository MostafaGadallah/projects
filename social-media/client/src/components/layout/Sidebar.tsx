import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Search, Bell, User as UserIcon, LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Avatar } from '../common/Avatar';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { unreadCount } = useSocket();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Search', path: '/search', icon: Search },
    {
      label: 'Notifications',
      path: '/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { label: 'Profile', path: user ? `/profile/${user.username}` : '/login', icon: UserIcon },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen sticky top-0 border-r border-zinc-800 p-4 bg-zinc-950 text-zinc-100 justify-between select-none">
      <div className="flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-3 py-2 text-purple-500 font-extrabold text-2xl tracking-tight">
          <div className="p-2 bg-purple-600/10 border border-purple-500/30 rounded-xl">
            <Sparkles className="w-6 h-6 text-purple-400" />
          </div>
          <span className="bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">
            Pulse
          </span>
        </div>

        {/* Nav Links */}
        <nav className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between px-4 py-3 rounded-xl font-medium text-sm transition-all duration-150 ${
                    isActive
                      ? 'bg-purple-600/15 text-purple-400 border border-purple-500/30 font-semibold'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                  }`
                }
              >
                <div className="flex items-center gap-3.5">
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 text-xs font-bold bg-purple-600 text-white rounded-full">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Footer Profile & Logout */}
      {user && (
        <div className="flex flex-col gap-2 pt-4 border-t border-zinc-900">
          <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar src={user.avatarUrl} name={user.displayName} size="md" />
              <div className="flex flex-1 items-center justify-between gap-1 min-w-0">
                <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                  {user.displayName}
                </span>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="p-2 shrink-0 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
            <span className="text-xs text-zinc-400 whitespace-nowrap">@{user.username}</span>
          </div>
        </div>
      )}
    </aside>
  );
};
