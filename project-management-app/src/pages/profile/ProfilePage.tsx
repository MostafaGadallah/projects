import React, { useState } from 'react';
import { Mail, Shield, Sun, Moon, LogOut, Check } from 'lucide-react';
import { PageContainer } from '@/components/ui/PageContainer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import type { ThemeMode } from '@/context/ThemeContext';
import { formatDate } from '@/utils/formatters';

const THEMES: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
  { value: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
  { value: 'system', label: 'System', icon: <Shield className="w-4 h-4" /> },
];

export const ProfilePage: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [savedAt, setSavedAt] = useState<string | null>(null);

  return (
    <PageContainer title="Profile" subtitle="Your account details and how PlanPulse looks on this device">
      <Card>
        <CardContent className="p-6 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center text-xl font-bold shrink-0">
              {(user?.name || 'A').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user?.name || 'Account'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
            </div>
            <Badge variant="primary" size="md" className="ml-auto shrink-0">
              {user?.role ? user.role[0].toUpperCase() + user.role.slice(1) : 'Member'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Email</span>
              <span className="text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400" /> {user?.email || '—'}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Member since</span>
              <span className="text-sm text-slate-900 dark:text-slate-100">
                {user?.createdAt ? formatDate(user.createdAt) : '—'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 flex flex-col gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Appearance</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              PlanPulse follows your system setting unless you pick one here.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setTheme(option.value);
                  setSavedAt(new Date().toISOString());
                }}
                className={`inline-flex items-center gap-2 h-11 px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  theme === option.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {option.icon}
                {option.label}
                {theme === option.value && <Check className="w-4 h-4" />}
              </button>
            ))}
          </div>
          {savedAt && (
            <p className="text-xs text-slate-500 dark:text-slate-400">Saved. This device will remember it.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Session</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Signing out clears this browser's copy of your workspace.</p>
          </div>
          <Button variant="secondary" onClick={logout} className="h-11 whitespace-nowrap shrink-0">
            <LogOut className="w-4 h-4" /> Sign out
          </Button>
        </CardContent>
      </Card>
    </PageContainer>
  );
};
