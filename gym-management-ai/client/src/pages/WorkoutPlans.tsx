import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AlertTriangle, Plus } from 'lucide-react';
import { apiList, apiPost, errorMessage } from '../lib/api';
import { useResource } from '../lib/useResource';
import type { Member, Page, WorkoutGoal, WorkoutPlan, WorkoutPlanStatus } from '../lib/types';
import { formatDate, humanize, shortId, statusTone } from '../lib/format';
import { useAuth } from '../auth/AuthContext';
import { can } from '../lib/permissions';
import { MemberPicker } from '../components/MemberPicker';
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

const STATUS_OPTIONS: Array<{ value: '' | WorkoutPlanStatus; label: string }> = [
  { value: '', label: 'All plans' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
];

function GeneratePlanDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const toast = useToast();
  const [member, setMember] = useState<Member | null>(null);
  const [goal, setGoal] = useState<WorkoutGoal>('STRENGTH');
  const [days, setDays] = useState(3);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setMember(null);
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!member) {
      setError('Choose the member this plan is for.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await apiPost<WorkoutPlan>('/workout-plans/generate', {
        memberId: member.id,
        goal,
        daysPerWeek: days,
      });
      toast.success('Plan generated');
      setMember(null);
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
      onClose={close}
      title="Generate a workout plan"
      description="Built from the server's own exercise catalogue, the same way for the same request."
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Generate plan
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

        <Field
          label="Member"
          htmlFor="plan-member"
          hint="The member needs an active membership and no open plan."
        >
          <MemberPicker
            id="plan-member"
            value={member}
            onChange={(next) => {
              setMember(next);
              setError(null);
            }}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Goal" htmlFor="plan-goal">
            <Select
              id="plan-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value as WorkoutGoal)}
            >
              <option value="STRENGTH">Strength</option>
              <option value="WEIGHT_LOSS">Weight loss</option>
              <option value="ENDURANCE">Endurance</option>
            </Select>
          </Field>

          <Field label="Days a week" htmlFor="plan-days">
            <Select
              id="plan-days"
              value={String(days)}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              {[2, 3, 4, 5, 6].map((value) => (
                <option key={value} value={value}>
                  {value} days
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
    </Dialog>
  );
}

export function WorkoutPlansPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Starting a plan needs a member to pick, and the member directory is
  // staff-only, so a coach account can review and approve but not start one.
  const canPickMembers = can(user?.role, 'members');
  const [status, setStatus] = useState<'' | WorkoutPlanStatus>('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);

  const plans = useResource<Page<WorkoutPlan>>(
    () => apiList<WorkoutPlan>('/workout-plans', { page, limit: 20, status: status || undefined }),
    [page, status]
  );

  // Plan rows carry a member id, not a name. The members list is staff-only, so
  // a coach account falls back to the short id rather than a broken request.
  const members = useResource<Member[]>(
    async () => (await apiList<Member>('/members', { limit: 100 })).items,
    []
  );

  const memberName = (memberId: string): string => {
    const match = members.data?.find((member) => member.id === memberId);
    return match ? match.fullName : `Member ${shortId(memberId)}`;
  };

  const openDetail = (planId: string) => navigate(`/workout-plans/${planId}`);

  return (
    <div>
      <PageHeader
        title="Workout plans"
        description="Plans generated for a member, and the ones waiting for approval."
        actions={
          canPickMembers ? (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus aria-hidden className="size-4" />
              Generate plan
            </Button>
          ) : undefined
        }
      />

      {!canPickMembers ? (
        <p className="mb-4 rounded-lg border border-surface-200 bg-surface-0 px-3 py-2 text-xs text-ink-600">
          Plans are started from the front desk, where the member directory is available. A coach
          can open a plan, read every exercise and approve it.
        </p>
      ) : null}

      <Card>
        <div className="flex flex-col gap-2 border-b border-surface-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="sm:w-48">
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as '' | WorkoutPlanStatus);
                setPage(1);
              }}
              aria-label="Filter by plan status"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          {plans.data ? (
            <p className="text-xs text-ink-500">
              {plans.data.meta.total} {plans.data.meta.total === 1 ? 'plan' : 'plans'}
            </p>
          ) : null}
        </div>

        {plans.loading && !plans.data ? (
          <LoadingState label="Loading plans" />
        ) : plans.error ? (
          <ErrorState message={plans.error} onRetry={plans.reload} />
        ) : plans.data && plans.data.items.length === 0 ? (
          <EmptyState
            title={status ? `No ${status.toLowerCase()} plans` : 'No workout plans yet'}
            description="Generate one for a member with an active membership."
            action={
              canPickMembers ? (
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus aria-hidden className="size-4" />
                  Generate plan
                </Button>
              ) : undefined
            }
          />
        ) : plans.data ? (
          <>
            <DataTable columns={['Member', 'Goal', 'Days', 'Exercises', 'Status', 'Created']}>
              {plans.data.items.map((plan) => (
                <Tr key={plan.id} onClick={() => openDetail(plan.id)}>
                  <Td>
                    <Link
                      to={`/workout-plans/${plan.id}`}
                      className="font-medium text-ink-900 underline-offset-2 hover:underline"
                    >
                      {memberName(plan.memberId)}
                    </Link>
                  </Td>
                  <Td>{humanize(plan.goal)}</Td>
                  <Td>{plan.daysPerWeek}</Td>
                  <Td>{plan._count?.exercises ?? '—'}</Td>
                  <Td>
                    <Badge tone={statusTone(plan.status)}>{humanize(plan.status)}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-600">{formatDate(plan.createdAt)}</Td>
                </Tr>
              ))}
            </DataTable>

            <MobileCards>
              {plans.data.items.map((plan) => (
                <MobileCard key={plan.id} onClick={() => openDetail(plan.id)}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {memberName(plan.memberId)}
                      </p>
                      <p className="text-xs text-ink-500">
                        {humanize(plan.goal)} · {plan.daysPerWeek} days a week
                      </p>
                    </div>
                    <Badge tone={statusTone(plan.status)}>{humanize(plan.status)}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-500">
                    {plan._count?.exercises ?? 0} exercises · {formatDate(plan.createdAt)}
                  </p>
                </MobileCard>
              ))}
            </MobileCards>

            <Pagination
              page={plans.data.meta.page}
              totalPages={plans.data.meta.totalPages}
              total={plans.data.meta.total}
              onPage={setPage}
            />
          </>
        ) : null}
      </Card>

      <p className="mt-3 text-xs text-ink-500">
        A plan starts as a draft. Opening it shows every exercise and the approval action.
        {canPickMembers ? (
          <>
            {' '}
            <Link to="/members" className="text-brand-700 underline underline-offset-2">
              Members
            </Link>
          </>
        ) : null}
      </p>

      {canPickMembers ? (
        <GeneratePlanDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onCreated={plans.reload}
        />
      ) : null}
    </div>
  );
}
