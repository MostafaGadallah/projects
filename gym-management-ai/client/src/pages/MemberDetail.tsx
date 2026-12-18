import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  Dumbbell,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { apiDelete, apiGet, apiList, apiPost, errorMessage } from '../lib/api';
import { useResource } from '../lib/useResource';
import { usePlanDirectory } from '../lib/directories';
import { serverFieldErrors } from '../lib/forms';
import type {
  CheckIn,
  Measurement,
  Member,
  Page,
  Subscription,
  Trend,
  WorkoutPlan,
} from '../lib/types';
import {
  daysUntil,
  formatDate,
  formatDateTime,
  formatMoney,
  formatTime,
  humanize,
  statusTone,
} from '../lib/format';
import { MemberFormDialog } from '../components/MemberFormDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingState,
  PageHeader,
  cx,
} from '../components/ui';

const measurementSchema = z.object({
  weightKg: z.coerce.number().positive('Enter a weight above zero').max(500, 'That is not plausible'),
  bodyFatPct: z
    .union([z.literal(''), z.coerce.number().min(1, 'At least 1%').max(70, 'At most 70%')])
    .optional(),
  waistCm: z
    .union([z.literal(''), z.coerce.number().positive('Above zero').max(300, 'Not plausible')])
    .optional(),
  measuredAt: z.string().optional(),
});

type MeasurementValues = z.infer<typeof measurementSchema>;

function RecordMeasurementDialog({
  open,
  onClose,
  memberId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  memberId: string;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MeasurementValues>({
    resolver: zodResolver(measurementSchema),
    defaultValues: { weightKg: undefined, bodyFatPct: '', waistCm: '', measuredAt: '' },
  });

  useEffect(() => {
    if (open) {
      setFormError(null);
      reset({ weightKg: undefined, bodyFatPct: '', waistCm: '', measuredAt: '' });
    }
  }, [open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await apiPost<Measurement>('/progress', {
        memberId,
        weightKg: values.weightKg,
        ...(values.bodyFatPct === '' || values.bodyFatPct === undefined
          ? {}
          : { bodyFatPct: values.bodyFatPct }),
        ...(values.waistCm === '' || values.waistCm === undefined ? {} : { waistCm: values.waistCm }),
        ...(values.measuredAt ? { measuredAt: values.measuredAt } : {}),
      });
      toast.success('Measurement recorded');
      onSaved();
      onClose();
    } catch (error) {
      const fieldErrors = serverFieldErrors(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        if (field === 'weightKg' || field === 'bodyFatPct' || field === 'waistCm' || field === 'measuredAt') {
          setError(field, { message });
        }
      }
      setFormError(errorMessage(error));
    }
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Record a measurement"
      description="Weight is required; body fat and waist are optional."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="measurement-form" loading={isSubmitting}>
            Save measurement
          </Button>
        </>
      }
    >
      <form id="measurement-form" className="space-y-4" onSubmit={onSubmit} noValidate>
        {formError ? (
          <div className="flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>{formError}</p>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Weight (kg)" htmlFor="weight" error={errors.weightKg?.message}>
            <Input
              id="weight"
              type="number"
              step="0.1"
              inputMode="decimal"
              aria-invalid={Boolean(errors.weightKg)}
              {...register('weightKg')}
            />
          </Field>
          <Field label="Body fat (%)" htmlFor="bodyFat" error={errors.bodyFatPct?.message}>
            <Input
              id="bodyFat"
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="Optional"
              {...register('bodyFatPct')}
            />
          </Field>
          <Field label="Waist (cm)" htmlFor="waist" error={errors.waistCm?.message}>
            <Input
              id="waist"
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="Optional"
              {...register('waistCm')}
            />
          </Field>
          <Field
            label="Date"
            htmlFor="measuredAt"
            error={errors.measuredAt?.message}
            hint="Leave empty for today."
          >
            <Input id="measuredAt" type="date" {...register('measuredAt')} />
          </Field>
        </div>
      </form>
    </Dialog>
  );
}

export function MemberDetailPage() {
  const { memberId = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const plans = usePlanDirectory();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [measureOpen, setMeasureOpen] = useState(false);

  const member = useResource<Member>(() => apiGet<Member>(`/members/${memberId}`), [memberId]);

  // Nothing else is fetched until the member itself is known to exist, so a
  // stale link produces one 404 instead of four.
  const hasMember = Boolean(member.data);
  const subscriptions = useResource<Subscription[]>(
    async () =>
      (await apiList<Subscription>('/subscriptions', { memberId, limit: 10 })).items,
    [memberId, hasMember],
    { enabled: hasMember }
  );
  const checkIns = useResource<CheckIn[]>(
    async () => (await apiList<CheckIn>('/check-ins', { memberId, limit: 5 })).items,
    [memberId, hasMember],
    { enabled: hasMember }
  );
  const measurements = useResource<Page<Measurement>>(
    () => apiList<Measurement>(`/progress/members/${memberId}`, { limit: 30 }),
    [memberId, hasMember],
    { enabled: hasMember }
  );
  const trend = useResource<{ memberId: string; trends: Trend[] }>(
    () => apiGet<{ memberId: string; trends: Trend[] }>(`/progress/members/${memberId}/trend`),
    [memberId, hasMember],
    { enabled: hasMember }
  );
  const plansForMember = useResource<WorkoutPlan[]>(
    async () => (await apiList<WorkoutPlan>('/workout-plans', { memberId, limit: 5 })).items,
    [memberId, hasMember],
    { enabled: hasMember }
  );

  const openSubscription = subscriptions.data?.find((item) =>
    ['PENDING', 'ACTIVE', 'FROZEN'].includes(item.status)
  );

  const checkIn = async () => {
    try {
      await apiPost<CheckIn>('/check-ins', { memberId });
      toast.success('Checked in');
      checkIns.reload();
      subscriptions.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeMember = async () => {
    try {
      await apiDelete(`/members/${memberId}`);
      toast.success('Member removed');
      navigate('/members', { replace: true });
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  const weightSeries = [...(measurements.data?.items ?? [])]
    .reverse()
    .map((item) => ({ date: formatDate(item.measuredAt), weight: item.weightKg }));

  const weightTrend = trend.data?.trends.find((item) => item.metric === 'weightKg');

  if (member.loading && !member.data) {
    return (
      <Card>
        <LoadingState label="Loading member" />
      </Card>
    );
  }

  if (member.error) {
    const notFound = member.error.toLowerCase().includes('no member');
    return (
      <div>
        <BackLink />
        <Card>
          {notFound ? (
            <EmptyState
              title="This member is not on file"
              description="The record may have been deleted, or the link may be out of date."
              action={
                <Button variant="secondary" onClick={() => navigate('/members')}>
                  Back to members
                </Button>
              }
            />
          ) : (
            <ErrorState message={member.error} onRetry={member.reload} />
          )}
        </Card>
      </div>
    );
  }

  if (!member.data) return null;

  const data = member.data;

  return (
    <div>
      <BackLink />

      <PageHeader
        title={data.fullName}
        description={`${data.email}${data.phone ? ` · ${data.phone}` : ''} · joined ${formatDate(data.joinedAt)}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil aria-hidden className="size-4" />
              Edit
            </Button>
            <Button variant="secondary" onClick={checkIn}>
              <CalendarPlus aria-hidden className="size-4" />
              Check in
            </Button>
            <Button variant="secondary" onClick={() => setDeleteOpen(true)}>
              <Trash2 aria-hidden className="size-4" />
              Delete
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge tone={statusTone(data.status)}>{humanize(data.status)}</Badge>
        <span className="text-sm text-ink-600">
          {data.plan ? `On the ${data.plan.name} plan` : 'No plan on the member record'}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Membership"
            action={
              <Link
                to={`/memberships?memberId=${data.id}`}
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700"
              >
                <Plus aria-hidden className="size-4" />
                New membership
              </Link>
            }
          />
          {!subscriptions.data && !subscriptions.error ? (
            <LoadingState label="Loading memberships" />
          ) : subscriptions.error ? (
            <ErrorState message={subscriptions.error} onRetry={subscriptions.reload} />
          ) : openSubscription ? (
            <div className="space-y-3 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-ink-900">{openSubscription.plan.name}</p>
                  <p className="text-xs text-ink-500">
                    {formatMoney(openSubscription.plan.priceCents)} ·{' '}
                    {openSubscription.plan.durationDays} days
                  </p>
                </div>
                <Badge tone={statusTone(openSubscription.status)}>
                  {humanize(openSubscription.status)}
                </Badge>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-ink-500">Started</dt>
                  <dd className="text-ink-800">{formatDate(openSubscription.startDate)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-500">Ends</dt>
                  <dd className="text-ink-800">
                    {formatDate(openSubscription.endDate)}
                    <span className="ml-1 text-xs text-ink-500">
                      ({daysUntil(openSubscription.endDate)} days)
                    </span>
                  </dd>
                </div>
                {openSubscription.frozenUntil ? (
                  <div className="col-span-2">
                    <dt className="text-xs text-ink-500">Frozen until</dt>
                    <dd className="text-ink-800">{formatDate(openSubscription.frozenUntil)}</dd>
                  </div>
                ) : null}
              </dl>
              <Link
                to="/memberships"
                className="inline-flex min-h-11 items-center text-sm font-medium text-brand-700"
              >
                Manage memberships
              </Link>
            </div>
          ) : (
            <EmptyState
              title="No open membership"
              description="Freeze, resume and cancel actions live on the memberships screen."
              action={
                <Link
                  to={`/memberships?memberId=${data.id}`}
                  className="inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700"
                >
                  Start a membership
                </Link>
              }
            />
          )}
        </Card>

        <Card>
          <CardHeader
            title="Check-ins"
            action={
              <span className="text-xs text-ink-500">
                {checkIns.data ? `${checkIns.data.length} recent` : ''}
              </span>
            }
          />
          {!checkIns.data && !checkIns.error ? (
            <LoadingState label="Loading check-ins" />
          ) : checkIns.error ? (
            <ErrorState message={checkIns.error} onRetry={checkIns.reload} />
          ) : checkIns.data && checkIns.data.length > 0 ? (
            <ul className="divide-y divide-surface-200">
              {checkIns.data.map((item) => (
                <li key={item.id} className="flex items-center justify-between px-4 py-2.5 sm:px-5">
                  <span className="text-sm text-ink-700">{formatDate(item.checkedInAt)}</span>
                  <span className="text-sm text-ink-500">{formatTime(item.checkedInAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No check-ins yet"
              description="Use Check in above to record today's visit."
            />
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Progress"
            description={
              weightTrend && weightTrend.readings > 1
                ? `Weight ${weightTrend.first} kg to ${weightTrend.last} kg (${weightTrend.change! > 0 ? '+' : ''}${weightTrend.change} kg)`
                : 'Weight, body fat and waist over time'
            }
            action={
              <Button variant="secondary" onClick={() => setMeasureOpen(true)}>
                <Plus aria-hidden className="size-4" />
                Record measurement
              </Button>
            }
          />
          {!measurements.data && !measurements.error ? (
            <LoadingState label="Loading progress" />
          ) : measurements.error ? (
            <ErrorState message={measurements.error} onRetry={measurements.reload} />
          ) : weightSeries.length > 0 ? (
            <div className="p-2 sm:p-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightSeries} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                    <CartesianGrid stroke="#e3e7eb" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#5f6c7b', fontSize: 12 }}
                      axisLine={{ stroke: '#d2d8de' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#5f6c7b', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                      domain={['dataMin - 2', 'dataMax + 2']}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value} kg`, 'Weight']}
                      contentStyle={{ borderRadius: 8, border: '1px solid #e3e7eb', fontSize: 12 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#0f766e"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#0f766e' }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {trend.data?.trends.map((item) => (
                  <div key={item.metric} className="rounded-lg border border-surface-200 p-3">
                    <p className="text-xs text-ink-500">
                      {item.metric === 'weightKg'
                        ? 'Weight'
                        : item.metric === 'bodyFatPct'
                          ? 'Body fat'
                          : 'Waist'}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-ink-900">
                      {item.last === null
                        ? 'No readings'
                        : `${item.last}${item.metric === 'weightKg' ? ' kg' : item.metric === 'waistCm' ? ' cm' : '%'}`}
                    </p>
                    <p className="text-xs text-ink-500">
                      {item.readings} {item.readings === 1 ? 'reading' : 'readings'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No measurements yet"
              description="Record the first measurement to start the trend line."
            />
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Workout plans"
            action={
              <Link
                to="/workout-plans"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700"
              >
                <Dumbbell aria-hidden className="size-4" />
                All plans
              </Link>
            }
          />
          {!plansForMember.data && !plansForMember.error ? (
            <LoadingState label="Loading plans" />
          ) : plansForMember.error ? (
            <ErrorState message={plansForMember.error} onRetry={plansForMember.reload} />
          ) : plansForMember.data && plansForMember.data.length > 0 ? (
            <ul className="divide-y divide-surface-200">
              {plansForMember.data.map((plan) => (
                <li key={plan.id}>
                  <Link
                    to={`/workout-plans/${plan.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-50 sm:px-5"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink-900">{humanize(plan.goal)}</p>
                      <p className="text-xs text-ink-500">
                        {plan.daysPerWeek} days a week ·{' '}
                        {plan._count ? `${plan._count.exercises} exercises` : 'open plan'}
                      </p>
                    </div>
                    <Badge tone={statusTone(plan.status)}>{humanize(plan.status)}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No workout plan"
              description="Plans are generated for a member with an active membership."
              action={
                <Link
                  to="/workout-plans"
                  className="inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700"
                >
                  Generate a plan
                </Link>
              }
            />
          )}
        </Card>
      </div>

      <p className="mt-4 text-xs text-ink-500">
        Record created {formatDateTime(data.createdAt)} · last updated {formatDateTime(data.updatedAt)}
      </p>

      <MemberFormDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        member={data}
        plans={plans}
        onSaved={() => {
          member.reload();
          subscriptions.reload();
        }}
      />

      <RecordMeasurementDialog
        open={measureOpen}
        onClose={() => setMeasureOpen(false)}
        memberId={data.id}
        onSaved={() => {
          measurements.reload();
          trend.reload();
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={removeMember}
        title={`Delete ${data.fullName}?`}
        description="This removes the member and everything attached to them: memberships, payments, check-ins, plans and measurements. It cannot be undone."
        confirmLabel="Delete member"
        destructive
      >
        <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
          If the membership should simply end, cancel it on the memberships screen instead. The
          member record then stays for history.
        </p>
      </ConfirmDialog>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/members"
      className={cx(
        'mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900'
      )}
    >
      <ArrowLeft aria-hidden className="size-4" />
      Members
    </Link>
  );
}
