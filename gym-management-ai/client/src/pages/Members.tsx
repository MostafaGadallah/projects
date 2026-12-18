import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { apiList } from '../lib/api';
import { useResource } from '../lib/useResource';
import { useDebounced } from '../lib/useDebounced';
import { usePlanDirectory } from '../lib/directories';
import type { Member, MemberStatus, Page } from '../lib/types';
import { formatDate, humanize, statusTone } from '../lib/format';
import { MemberFormDialog } from '../components/MemberFormDialog';
import { DataTable, MobileCard, MobileCards, Td, Tr } from '../components/Table';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
} from '../components/ui';

const STATUS_OPTIONS: Array<{ value: '' | MemberStatus; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PAUSED', label: 'Paused' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function MembersPage() {
  const navigate = useNavigate();
  const plans = usePlanDirectory();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounced(searchInput.trim());
  const [status, setStatus] = useState<'' | MemberStatus>('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);

  const members = useResource<Page<Member>>(
    () =>
      apiList<Member>('/members', {
        page,
        limit: 20,
        search: search || undefined,
        status: status || undefined,
      }),
    [page, search, status]
  );

  const filtersActive = search.length > 0 || status !== '';

  const clearFilters = () => {
    setSearchInput('');
    setStatus('');
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Members"
        description="Everyone on file, with the plan they are on."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus aria-hidden className="size-4" />
            Add member
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-surface-200 p-3 sm:flex-row sm:items-center sm:p-4">
          <div className="relative flex-1">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, email or phone"
              aria-label="Search members"
              className="pl-9"
            />
          </div>
          <div className="sm:w-48">
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as '' | MemberStatus);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {members.loading && !members.data ? (
          <LoadingState label="Loading members" />
        ) : members.error ? (
          <ErrorState message={members.error} onRetry={members.reload} />
        ) : members.data && members.data.items.length === 0 ? (
          <EmptyState
            title={filtersActive ? 'No members match those filters' : 'No members yet'}
            description={
              filtersActive
                ? 'Try a different search, or clear the filters to see everyone.'
                : 'Add the first member to start tracking memberships, payments and check-ins.'
            }
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => setFormOpen(true)}>
                  <Plus aria-hidden className="size-4" />
                  Add member
                </Button>
              )
            }
          />
        ) : members.data ? (
          <>
            <DataTable columns={['Member', 'Plan', 'Status', 'Joined', '']}>
              {members.data.items.map((member) => (
                <Tr key={member.id} onClick={() => navigate(`/members/${member.id}`)}>
                  <Td>
                    <Link
                      to={`/members/${member.id}`}
                      className="font-medium text-ink-900 underline-offset-2 hover:underline"
                    >
                      {member.fullName}
                    </Link>
                    <p className="text-xs text-ink-500">{member.email}</p>
                  </Td>
                  <Td>{member.plan ? member.plan.name : <span className="text-ink-400">No plan</span>}</Td>
                  <Td>
                    <Badge tone={statusTone(member.status)}>{humanize(member.status)}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-600">{formatDate(member.joinedAt)}</Td>
                  <Td align="right">
                    <ChevronRight aria-hidden className="ml-auto size-4 text-ink-400" />
                  </Td>
                </Tr>
              ))}
            </DataTable>

            <MobileCards>
              {members.data.items.map((member) => (
                <MobileCard key={member.id} onClick={() => navigate(`/members/${member.id}`)}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">{member.fullName}</p>
                      <p className="truncate text-xs text-ink-500">{member.email}</p>
                    </div>
                    <Badge tone={statusTone(member.status)}>{humanize(member.status)}</Badge>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-ink-500">
                    <span>{member.plan ? member.plan.name : 'No plan'}</span>
                    <span>Joined {formatDate(member.joinedAt)}</span>
                  </div>
                </MobileCard>
              ))}
            </MobileCards>

            <Pagination
              page={members.data.meta.page}
              totalPages={members.data.meta.totalPages}
              total={members.data.meta.total}
              onPage={setPage}
            />
          </>
        ) : null}
      </Card>

      <MemberFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        plans={plans}
        onSaved={() => {
          members.reload();
          setPage(1);
        }}
      />

      <p className="mt-3 text-xs text-ink-500">
        Opening a member shows their membership, check-ins and progress.{' '}
        <Link to="/memberships" className="text-brand-700 underline underline-offset-2">
          Memberships
        </Link>
      </p>
    </div>
  );
}
