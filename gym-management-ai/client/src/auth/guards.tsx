import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthContext';
import { can, type Capability } from '../lib/permissions';
import { Button, Card } from '../components/ui';

function FullPageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center gap-2 text-sm text-ink-500">
      <Loader2 aria-hidden className="size-4 animate-spin" />
      <span>Loading your account</span>
    </div>
  );
}

/** Sends anyone without a session to the sign-in screen, remembering where. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <FullPageLoader />;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;

  return <>{children}</>;
}

/** A role that cannot open this screen sees why, instead of a broken page. */
export function RequireCapability({
  capability,
  children,
}: {
  capability: Capability;
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (!can(user?.role, capability)) {
    return (
      <Card className="mx-auto max-w-md p-6 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-warning-50 text-warning-600">
          <ShieldAlert aria-hidden className="size-5" />
        </span>
        <h1 className="mt-3 text-base font-semibold text-ink-900">Not available for this account</h1>
        <p className="mt-1 text-sm text-ink-600">
          The API only serves this screen to an owner or front-desk account. Sign in with one of
          those to see it.
        </p>
        <Button variant="secondary" className="mt-4" onClick={() => window.history.back()}>
          Go back
        </Button>
      </Card>
    );
  }

  return <>{children}</>;
}
