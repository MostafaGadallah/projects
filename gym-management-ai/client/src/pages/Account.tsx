import { Link } from 'react-router';
import { Card } from '../components/ui';
import { useAuth } from '../auth/AuthContext';
import { roleLabel } from '../lib/permissions';
import { formatDate } from '../lib/format';

export function AccountPage() {
  const { user } = useAuth();
  const isMember = user?.role === 'MEMBER';

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">Account</h1>

      <Card className="mt-4 divide-y divide-surface-200">
        <dl className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
          <div>
            <dt className="text-xs font-medium tracking-wide text-ink-500 uppercase">Name</dt>
            <dd className="mt-0.5 text-sm text-ink-800">{user?.fullName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-ink-500 uppercase">Email</dt>
            <dd className="mt-0.5 text-sm break-all text-ink-800">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-ink-500 uppercase">Role</dt>
            <dd className="mt-0.5 text-sm text-ink-800">{roleLabel(user?.role)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-ink-500 uppercase">Created</dt>
            <dd className="mt-0.5 text-sm text-ink-800">
              {user ? formatDate(user.createdAt) : '—'}
            </dd>
          </div>
        </dl>
      </Card>

      {isMember ? (
        <Card className="mt-4 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-ink-900">No member tools on this account yet</h2>
          <p className="mt-1 max-w-prose text-sm text-ink-600">
            This build of the API serves staff screens only: members, memberships, payments,
            check-ins and workout plans are all staff endpoints. A member account can see its own
            profile and nothing else. Ask the front desk for your membership details.
          </p>
        </Card>
      ) : (
        <Card className="mt-4 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-ink-900">What this account can open</h2>
          <p className="mt-1 max-w-prose text-sm text-ink-600">
            The navigation shows only the screens the API allows for the {roleLabel(user?.role)}{' '}
            role. Screens that would need an endpoint the server does not have are not built.
          </p>
          <Link
            to="/"
            className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-brand-700 underline underline-offset-2"
          >
            Go to my start screen
          </Link>
        </Card>
      )}
    </div>
  );
}
