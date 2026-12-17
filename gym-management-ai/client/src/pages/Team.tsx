import { apiGet } from '../lib/api';
import { useResource } from '../lib/useResource';
import type { PublicUser } from '../lib/types';
import { formatDate, initials } from '../lib/format';
import { ROLE_LABEL } from '../lib/permissions';
import { DataTable, MobileCard, MobileCards, Td, Tr } from '../components/Table';
import { Badge, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';

export function TeamPage() {
  const users = useResource<PublicUser[]>(() => apiGet<PublicUser[]>('/auth/users'), []);

  return (
    <div>
      <PageHeader
        title="Team"
        description="The accounts that can sign in to this gym."
      />

      <Card>
        {users.loading && !users.data ? (
          <LoadingState label="Loading accounts" />
        ) : users.error ? (
          <ErrorState message={users.error} onRetry={users.reload} />
        ) : users.data && users.data.length === 0 ? (
          <EmptyState title="No accounts" />
        ) : users.data ? (
          <>
            <DataTable columns={['Name', 'Email', 'Role', 'Status', 'Created']}>
              {users.data.map((account) => (
                <Tr key={account.id}>
                  <Td>
                    <span className="flex items-center gap-2">
                      <span className="flex size-8 items-center justify-center rounded-full bg-surface-100 text-xs font-semibold text-ink-700">
                        {initials(account.fullName)}
                      </span>
                      <span className="font-medium text-ink-900">{account.fullName}</span>
                    </span>
                  </Td>
                  <Td className="text-ink-600">{account.email}</Td>
                  <Td>
                    <Badge tone={account.role === 'ADMIN' ? 'brand' : 'neutral'}>
                      {ROLE_LABEL[account.role]}
                    </Badge>
                  </Td>
                  <Td>
                    <Badge tone={account.isActive ? 'positive' : 'danger'}>
                      {account.isActive ? 'Active' : 'Deactivated'}
                    </Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-600">{formatDate(account.createdAt)}</Td>
                </Tr>
              ))}
            </DataTable>

            <MobileCards>
              {users.data.map((account) => (
                <MobileCard key={account.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">{account.fullName}</p>
                      <p className="truncate text-xs text-ink-500">{account.email}</p>
                    </div>
                    <Badge tone={account.role === 'ADMIN' ? 'brand' : 'neutral'}>
                      {ROLE_LABEL[account.role]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-500">
                    {account.isActive ? 'Active' : 'Deactivated'} · added{' '}
                    {formatDate(account.createdAt)}
                  </p>
                </MobileCard>
              ))}
            </MobileCards>
          </>
        ) : null}
      </Card>

      <p className="mt-3 text-xs text-ink-500">
        Roles are set when an account is created: the first account owns the gym, later ones start
        as front desk. The API has no endpoint to change a role, so this screen is read-only.
      </p>
    </div>
  );
}
