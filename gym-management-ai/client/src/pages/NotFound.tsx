import { Link } from 'react-router';
import { Card } from '../components/ui';

export function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-md p-6 text-center">
      <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">Not found</p>
      <h1 className="mt-1 text-base font-semibold text-ink-900">This page does not exist</h1>
      <p className="mt-1 text-sm text-ink-600">
        The link may be old, or the address may have a typo.
      </p>
      <Link
        to="/"
        className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700"
      >
        Back to the start screen
      </Link>
    </Card>
  );
}
