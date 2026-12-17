import { useEffect, useState } from 'react';
import { AlertTriangle, Plus, UserMinus } from 'lucide-react';
import { apiGet, apiList, apiPost, errorMessage } from '../lib/api';
import { useResource } from '../lib/useResource';
import { useAuth } from '../auth/AuthContext';
import type { Assignment, Member, Page, PublicUser } from '../lib/types';
import { formatDate } from '../lib/format';
import { MemberPicker } from '../components/MemberPicker';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { DataTable, MobileCard, MobileCards, Td, Tr } from '../components/Table';
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
} from '../components/ui';

function AssignCoachDialog({
  open,
  onClose,
  coaches,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  coaches: PublicUser[];
  onCreated: () => void;
}) {
  const toast = useToast();
  const [coachId, setCoachId] = useState('');
  const [member, setMember] = useState<Member | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCoachId('');
    setMember(null);
    setError(null);
  }, [open]);

  const submit = async () => {
    if (!coachId || !member) {
      setError('Choose a coach and a member.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await apiPost<Assignment>('/coach-assignments', { coachId, memberId: member.id });
      toast.success('Coach assigned');
      onCreated();
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Assign a coach"
      description="A member can have one coach at a time."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Assign
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700"
          >
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        <Field label="Coach" htmlFor="assign-coach">
          <Select
            id="assign-coach"
            value={coachId}
            onChange={(event) => setCoachId(event.target.value)}
          >
            <option value="">Choose a coach</option>
            {coaches.map((coach) => (
              <option key={coach.id} value={coach.id}>
                {coach.fullName}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Member" htmlFor="assign-member">
          <MemberPicker
            id="assign-member"
            value={member}
            onChange={(next) => {
              setMember(next);
              setError(null);
            }}
          />
        </Field>
      </div>
    </Dialog>
  );
}

export function CoachesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [showEnded, setShowEnded] = useState(false);
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [endTarget, setEndTarget] = useState<Assignment | null>(null);

  const canListStaff = user?.role === 'ADMIN';

  const assignments = useResource<Page<Assignment>>(
    () =>
      apiList<Assignment>('/coach-assignments', {
        page,
        limit: 20,
        active: showEnded ? undefined : 'true',
      }),
    [page, showEnded]
  );

  // Staff accounts are an owner-only endpoint; without them the coach picker
  // has nothing to offer, which is why the action is hidden for the front desk.
  const coaches = useResource<PublicUser[]>(async () => {
    if (!canListStaff) return [];
    const users = await apiGet<PublicUser[]>('/auth/users');
    return users.filter((account) => account.role === 'COACH' && account.isActive);
  }, [canListStaff]);

  const endAssignment = async () => {
    if (!endTarget) return;
    try {
      await apiPost<Assignment>(`/coach-assignments/${endTarget.id}/end`);
      toast.success('Assignment ended');
      assignments.reload();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  return (
    <div>
      <PageHeader
        title="Coaches"
        description="Which coach holds which member."
        actions={
          canListStaff ? (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus aria-hidden className="size-4" />
              Assign coach
            </Button>
          ) : undefined
        }
      />

      {!canListStaff ? (
        <p className="mb-4 rounded-lg border border-surface-200 bg-surface-0 px-3 py-2 text-xs text-ink-600">
          Listing staff accounts is an owner-only endpoint, so a front-desk account can see
          assignments but cannot start a new one.
        </p>
      ) : null}

      <Card>
        <div className="flex flex-col gap-2 border-b border-surface-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex gap-2">
            <Button
              variant={showEnded ? 'secondary' : 'primary'}
              onClick={() => {
                setShowEnded(false);
                setPage(1);
              }}
              aria-pressed={!showEnded}
            >
              Active
            </Button>
            <Button
              variant={showEnded ? 'primary' : 'secondary'}
              onClick={() => {
                setShowEnded(true);
                setPage(1);
              }}
              aria-pressed={showEnded}
            >
              All
            </Button>
          </div>
          {assignments.data ? (
            <p className="text-xs text-ink-500">
              {assignments.data.meta.total}{' '}
              {assignments.data.meta.total === 1 ? 'assignment' : 'assignments'}
            </p>
          ) : null}
        </div>

        {assignments.loading && !assignments.data ? (
          <LoadingState label="Loading assignments" />
        ) : assignments.error ? (
          <ErrorState message={assignments.error} onRetry={assignments.reload} />
        ) : assignments.data && assignments.data.items.length === 0 ? (
          <EmptyState
            title={showEnded ? 'No assignments on record' : 'No active assignments'}
            description={
              showEnded
                ? 'Once a coach is assigned to a member it shows up here.'
                : 'Every member is without a coach right now.'
            }
            action={
              canListStaff ? (
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus aria-hidden className="size-4" />
                  Assign coach
                </Button>
              ) : undefined
            }
          />
        ) : assignments.data ? (
          <>
            <DataTable columns={['Coach', 'Member', 'Assigned', 'Status', '']}>
              {assignments.data.items.map((assignment) => (
                <Tr key={assignment.id}>
                  <Td className="font-medium text-ink-900">
                    {assignment.coach?.fullName ?? 'Coach'}
                  </Td>
                  <Td>{assignment.member?.fullName ?? 'Member'}</Td>
                  <Td className="whitespace-nowrap text-ink-600">
                    {formatDate(assignment.assignedAt)}
                  </Td>
                  <Td>
                    {assignment.endedAt ? (
                      <Badge tone="neutral">Ended {formatDate(assignment.endedAt)}</Badge>
                    ) : (
                      <Badge tone="positive">Active</Badge>
                    )}
                  </Td>
                  <Td align="right">
                    {assignment.endedAt ? null : (
                      <Button variant="ghost" onClick={() => setEndTarget(assignment)}>
                        <UserMinus aria-hidden className="size-4" />
                        End
                      </Button>
                    )}
                  </Td>
                </Tr>
              ))}
            </DataTable>

            <MobileCards>
              {assignments.data.items.map((assignment) => (
                <MobileCard key={assignment.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {assignment.member?.fullName ?? 'Member'}
                      </p>
                      <p className="text-xs text-ink-500">
                        {assignment.coach?.fullName ?? 'No coach'} · assigned{' '}
                        {formatDate(assignment.assignedAt)}
                      </p>
                    </div>
                    {assignment.endedAt ? (
                      <Badge tone="neutral">Ended</Badge>
                    ) : (
                      <Badge tone="positive">Active</Badge>
                    )}
                  </div>
                  {assignment.endedAt ? null : (
                    <div className="mt-2">
                      <Button variant="secondary" onClick={() => setEndTarget(assignment)}>
                        <UserMinus aria-hidden className="size-4" />
                        End assignment
                      </Button>
                    </div>
                  )}
                </MobileCard>
              ))}
            </MobileCards>

            <Pagination
              page={assignments.data.meta.page}
              totalPages={assignments.data.meta.totalPages}
              total={assignments.data.meta.total}
              onPage={setPage}
            />
          </>
        ) : null}
      </Card>

      <AssignCoachDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        coaches={coaches.data ?? []}
        onCreated={assignments.reload}
      />

      <ConfirmDialog
        open={Boolean(endTarget)}
        onClose={() => setEndTarget(null)}
        onConfirm={endAssignment}
        title="End this assignment?"
        description={
          endTarget
            ? `${endTarget.coach?.fullName ?? 'The coach'} will no longer hold ${endTarget.member?.fullName ?? 'this member'}. The history stays on record, and the member can be assigned again.`
            : undefined
        }
        confirmLabel="End assignment"
      />
    </div>
  );
}
