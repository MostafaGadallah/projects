import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Search, Bell, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export const MobileNav: React.FC = () => {
  const { user } = useAuth();
  const { unreadCount } = useSocket();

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
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/90 backdrop-blur-md border-t border-zinc-800 flex items-center justify-around py-2 px-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `relative p-2.5 rounded-xl transition-colors ${
                isActive ? 'text-purple-400 bg-purple-500/15' : 'text-zinc-400 hover:text-zinc-200'
              }`
            }
          >
            <Icon className="w-6 h-6" />
            {item.badge !== undefined && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 text-[10px] font-bold bg-purple-600 text-white rounded-full flex items-center justify-center">
                {item.badge > 9 ? '9+' : item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};
