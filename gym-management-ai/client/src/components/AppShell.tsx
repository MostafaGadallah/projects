import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import {
  CalendarCheck,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { can, roleLabel, type Capability } from '../lib/permissions';
import { initials } from '../lib/format';
import { cx } from './ui';

interface NavItem {
  to: string;
  label: string;
  capability: Capability;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', capability: 'dashboard', icon: LayoutDashboard },
  { to: '/members', label: 'Members', capability: 'members', icon: Users },
  { to: '/memberships', label: 'Memberships', capability: 'subscriptions', icon: CreditCard },
  { to: '/payments', label: 'Payments', capability: 'payments', icon: Wallet },
  { to: '/check-ins', label: 'Check-ins', capability: 'checkIns', icon: CalendarCheck },
  { to: '/workout-plans', label: 'Workout plans', capability: 'plans', icon: Dumbbell },
  { to: '/coaches', label: 'Coaches', capability: 'coaches', icon: UserCog },
  { to: '/team', label: 'Team', capability: 'team', icon: ShieldCheck },
  { to: '/account', label: 'Account', capability: 'account', icon: UserRound },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
        G
      </span>
      <span className="text-base font-semibold tracking-tight text-ink-900">GymOS</span>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const items = NAV.filter((item) => can(user?.role, item.capability));

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cx(
              'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
              isActive
                ? 'bg-brand-50 text-brand-700'
                : 'text-ink-600 hover:bg-surface-100 hover:text-ink-900'
            )
          }
        >
          <item.icon aria-hidden className="size-4.5 shrink-0" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function AccountBlock({ onSignOut }: { onSignOut: () => void }) {
  const { user } = useAuth();

  return (
    <div className="border-t border-surface-200 pt-3">
      <div className="flex items-center gap-2.5 px-1 pb-2">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-100 text-xs font-semibold text-ink-700">
          {initials(user?.fullName ?? '')}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink-900">{user?.fullName}</p>
          <p className="truncate text-xs text-ink-500">{roleLabel(user?.role)}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-600 hover:bg-surface-100 hover:text-ink-900"
      >
        <LogOut aria-hidden className="size-4.5" />
        Sign out
      </button>
    </div>
  );
}

export function AppShell() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleSignOut = () => {
    signOut();
    navigate('/sign-in', { replace: true });
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between border-r border-surface-200 bg-surface-0 px-3 py-4 lg:flex">
        <div className="space-y-6">
          <div className="px-2">
            <Brand />
          </div>
          <NavList />
        </div>
        <AccountBlock onSignOut={handleSignOut} />
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-surface-200 bg-surface-0 px-3 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          className="flex size-11 items-center justify-center rounded-lg text-ink-600 hover:bg-surface-100"
        >
          <Menu aria-hidden className="size-5" />
        </button>
        <Brand />
        <div className="size-11" aria-hidden />
      </div>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-900/45"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 flex w-[17rem] max-w-[85vw] flex-col justify-between bg-surface-0 px-3 py-4 shadow-xl"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <Brand />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="flex size-11 items-center justify-center rounded-lg text-ink-500 hover:bg-surface-100"
                >
                  <X aria-hidden className="size-5" />
                </button>
              </div>
              <NavList onNavigate={() => setDrawerOpen(false)} />
            </div>
            <AccountBlock onSignOut={handleSignOut} />
          </div>
        </div>
      ) : null}

      <main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-[1100px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
