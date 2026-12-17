import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AlertTriangle, CalendarClock, Plus, Snowflake, Sun } from 'lucide-react';
import { apiGet, apiList, apiPost, errorMessage } from '../lib/api';
import { useResource } from '../lib/useResource';
import { usePlanDirectory } from '../lib/directories';
import type { Member, Page, Subscription, SubscriptionStatus } from '../lib/types';
import { daysUntil, formatDate, formatMoney, humanize, statusTone, toDayInput } from '../lib/format';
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
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
} from '../components/ui';

const STATUS_OPTIONS: Array<{ value: '' | SubscriptionStatus; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'FROZEN', label: 'Frozen' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function NewMembershipDialog({
  open,
  onClose,
  preselectedMember,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  preselectedMember: Member | null;
  onCreated: () => void;
}) {
  const toast = useToast();
  const plans = usePlanDirectory();
  const [member, setMember] = useState<Member | null>(preselectedMember);
  const [planId, setPlanId] = useState('');
  const [startDate, setStartDate] = useState(toDayInput());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMember(preselectedMember);
    setPlanId('');
    setStartDate(toDayInput());
    setError(null);
  }, [open, preselectedMember]);

  const selectedPlan = plans.find((plan) => plan.id === planId);

  const submit = async () => {
    setError(null);
    if (!member) {
      setError('Choose the member this membership is for.');
      return;
    }
    if (!planId) {
      setError('Choose a plan.');
      return;
    }

    setBusy(true);
    try {
      await apiPost<Subscription>('/subscriptions', {
        memberId: member.id,
        planId,
        ...(startDate ? { startDate } : {}),
      });
      toast.success('Membership started');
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
      title="New membership"
      description="A member can only have one open membership at a time."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Start membership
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

        <Field label="Member" htmlFor="membership-member">
          <MemberPicker id="membership-member" value={member} onChange={setMember} />
        </Field>

        <Field
          label="Plan"
          htmlFor="membership-plan"
          hint={
            selectedPlan
              ? `${formatMoney(selectedPlan.priceCents)} for ${selectedPlan.durationDays} days`
              : plans.length === 0
                ? 'No plans are in use yet.'
                : undefined
          }
        >
          <Select
            id="membership-plan"
            value={planId}
            onChange={(event) => setPlanId(event.target.value)}
          >
            <option value="">Choose a plan</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} · {formatMoney(plan.priceCents)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Start date" htmlFor="membership-start" hint="The end date follows the plan length.">
          <Input
            id="membership-start"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </Field>
      </div>
    </Dialog>
  );
}

function FreezeDialog({
  subscription,
  onClose,
  onDone,
}: {
  subscription: Subscription | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [until, setUntil] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (subscription) {
      setUntil('');
      setError(null);
    }
  }, [subscription]);

  const submit = async () => {
    if (!subscription) return;
    setError(null);
    setBusy(true);
    try {
      await apiPost<Subscription>(`/subscriptions/${subscription.id}/freeze`, { frozenUntil: until });
      toast.success('Membership frozen');
      onDone();
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={Boolean(subscription)}
      onClose={onClose}
      title="Freeze membership"
      description={
        subscription
          ? `${subscription.member.fullName} · ends ${formatDate(subscription.endDate)}`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!until}>
            Freeze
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
          label="Frozen until"
          htmlFor="freeze-until"
          hint="Must be after the current end date. The end date moves out by the frozen days when the member comes back."
        >
          <Input
            id="freeze-until"
            type="date"
            value={until}
            onChange={(event) => setUntil(event.target.value)}
          />
        </Field>
      </div>
    </Dialog>
  );
}

export function MembershipsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const memberFilter = searchParams.get('memberId');
  const [status, setStatus] = useState<'' | SubscriptionStatus>(
    (searchParams.get('status') as SubscriptionStatus | null) ?? ''
  );
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [freezeTarget, setFreezeTarget] = useState<Subscription | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Subscription | null>(null);
  const [preselectedMember, setPreselectedMember] = useState<Member | null>(null);
  const [sweepBusy, setSweepBusy] = useState(false);

  // Opening the screen from a member passes their id, so the list starts there.
  useEffect(() => {
    if (!memberFilter) {
      setPreselectedMember(null);
      return;
    }
    apiGet<Member>(`/members/${memberFilter}`)
      .then(setPreselectedMember)
      .catch(() => setPreselectedMember(null));
  }, [memberFilter]);

  const subscriptions = useResource<Page<Subscription>>(
    () =>
      apiList<Subscription>('/subscriptions', {
        page,
        limit: 20,
        status: status || undefined,
        memberId: memberFilter ?? undefined,
      }),
    [page, status, memberFilter]
  );

  const runSweep = async () => {
    setSweepBusy(true);
    try {
      const result = await apiPost<{ expired: number }>('/subscriptions/expire');
      toast.success(
        result.expired === 0
          ? 'No memberships were overdue'
          : `${result.expired} ${result.expired === 1 ? 'membership' : 'memberships'} marked expired`
      );
      subscriptions.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSweepBusy(false);
    }
  };

  const resume = async (subscription: Subscription) => {
    try {
      await apiPost<Subscription>(`/subscriptions/${subscription.id}/unfreeze`);
      toast.success('Membership resumed');
      subscriptions.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const cancel = async () => {
    if (!cancelTarget) return;
    try {
      await apiPost<Subscription>(`/subscriptions/${cancelTarget.id}/cancel`);
      toast.success('Membership cancelled');
      subscriptions.reload();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  const clearMemberFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('memberId');
    setSearchParams(next);
  };

  return (
    <div>
      <PageHeader
        title="Memberships"
        description="The memberships members are on, with freeze, resume and cancel."
        actions={
          <>
            <Button variant="secondary" onClick={runSweep} loading={sweepBusy}>
              <CalendarClock aria-hidden className="size-4" />
              Expire overdue
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden className="size-4" />
              New membership
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-surface-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="sm:w-48">
              <Select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as '' | SubscriptionStatus);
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
            {memberFilter ? (
              <button
                type="button"
                onClick={clearMemberFilter}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 text-sm font-medium text-brand-700"
              >
                {preselectedMember ? preselectedMember.fullName : 'One member'}
                <span className="text-xs font-normal">Clear</span>
              </button>
            ) : null}
          </div>
          {subscriptions.data ? (
            <p className="text-xs text-ink-500">
              {subscriptions.data.meta.total}{' '}
              {subscriptions.data.meta.total === 1 ? 'membership' : 'memberships'}
            </p>
          ) : null}
        </div>

        {subscriptions.loading && !subscriptions.data ? (
          <LoadingState label="Loading memberships" />
        ) : subscriptions.error ? (
          <ErrorState message={subscriptions.error} onRetry={subscriptions.reload} />
        ) : subscriptions.data && subscriptions.data.items.length === 0 ? (
          <EmptyState
            title="No memberships here"
            description={
              status
                ? `Nothing is ${status.toLowerCase()} right now.`
                : 'Start a membership for a member to see it here.'
            }
            action={
              <Button onClick={() => setCreateOpen(true)}>
                <Plus aria-hidden className="size-4" />
                New membership
              </Button>
            }
          />
        ) : subscriptions.data ? (
          <>
            <DataTable columns={['Member', 'Plan', 'Status', 'Period', '']}>
              {subscriptions.data.items.map((subscription) => (
                <Tr key={subscription.id}>
                  <Td>
                    <p className="font-medium text-ink-900">{subscription.member.fullName}</p>
                    <p className="text-xs text-ink-500">{subscription.member.email}</p>
                  </Td>
                  <Td>
                    <p>{subscription.plan.name}</p>
                    <p className="text-xs text-ink-500">{formatMoney(subscription.plan.priceCents)}</p>
                  </Td>
                  <Td>
                    <Badge tone={statusTone(subscription.status)}>
                      {humanize(subscription.status)}
                    </Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-600">
                    {formatDate(subscription.startDate)} → {formatDate(subscription.endDate)}
                    {subscription.status === 'ACTIVE' ? (
                      <span className="block text-xs text-ink-500">
                        {daysUntil(subscription.endDate)} days left
                      </span>
                    ) : null}
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-2">
                      {subscription.status === 'ACTIVE' ? (
                        <Button variant="secondary" onClick={() => setFreezeTarget(subscription)}>
                          <Snowflake aria-hidden className="size-4" />
                          Freeze
                        </Button>
                      ) : null}
                      {subscription.status === 'FROZEN' ? (
                        <Button variant="secondary" onClick={() => resume(subscription)}>
                          <Sun aria-hidden className="size-4" />
                          Resume
                        </Button>
                      ) : null}
                      {['ACTIVE', 'FROZEN', 'PENDING'].includes(subscription.status) ? (
                        <Button variant="secondary" onClick={() => setCancelTarget(subscription)}>
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  </Td>
                </Tr>
              ))}
            </DataTable>

            <MobileCards>
              {subscriptions.data.items.map((subscription) => (
                <MobileCard key={subscription.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {subscription.member.fullName}
                      </p>
                      <p className="text-xs text-ink-500">
                        {subscription.plan.name} · {formatMoney(subscription.plan.priceCents)}
                      </p>
                    </div>
                    <Badge tone={statusTone(subscription.status)}>
                      {humanize(subscription.status)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-500">
                    {formatDate(subscription.startDate)} → {formatDate(subscription.endDate)}
                    {subscription.status === 'ACTIVE'
                      ? ` · ${daysUntil(subscription.endDate)} days left`
                      : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {subscription.status === 'ACTIVE' ? (
                      <Button variant="secondary" onClick={() => setFreezeTarget(subscription)}>
                        <Snowflake aria-hidden className="size-4" />
                        Freeze
                      </Button>
                    ) : null}
                    {subscription.status === 'FROZEN' ? (
                      <Button variant="secondary" onClick={() => resume(subscription)}>
                        <Sun aria-hidden className="size-4" />
                        Resume
                      </Button>
                    ) : null}
                    {['ACTIVE', 'FROZEN', 'PENDING'].includes(subscription.status) ? (
                      <Button variant="secondary" onClick={() => setCancelTarget(subscription)}>
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </MobileCard>
              ))}
            </MobileCards>

            <Pagination
              page={subscriptions.data.meta.page}
              totalPages={subscriptions.data.meta.totalPages}
              total={subscriptions.data.meta.total}
              onPage={setPage}
            />
          </>
        ) : null}
      </Card>

      <NewMembershipDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        preselectedMember={preselectedMember}
        onCreated={subscriptions.reload}
      />

      <FreezeDialog
        subscription={freezeTarget}
        onClose={() => setFreezeTarget(null)}
        onDone={subscriptions.reload}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={cancel}
        title="Cancel this membership?"
        description={
          cancelTarget
            ? `${cancelTarget.member.fullName}'s ${cancelTarget.plan.name} membership will be cancelled and the member is taken off the plan. Cancelling cannot be undone; a new membership has to be started instead.`
            : undefined
        }
        confirmLabel="Cancel membership"
        destructive
      />
    </div>
  );
}
