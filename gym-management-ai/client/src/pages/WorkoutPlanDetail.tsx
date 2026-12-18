import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, BadgeCheck, TrendingUp } from 'lucide-react';
import { apiGet, apiList, apiPost, errorMessage } from '../lib/api';
import { useResource } from '../lib/useResource';
import type { Member, WorkoutPlan } from '../lib/types';
import { formatDate, humanize, shortId, statusTone } from '../lib/format';
import { useToast } from '../components/Toast';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  cx,
} from '../components/ui';

export function WorkoutPlanDetailPage() {
  const { planId = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const plan = useResource<WorkoutPlan>(() => apiGet<WorkoutPlan>(`/workout-plans/${planId}`), [planId]);

  // A coach cannot read the members endpoint, so the name is best effort.
  const members = useResource<Member[]>(
    async () => (await apiList<Member>('/members', { limit: 100 })).items,
    []
  );

  const approve = async () => {
    try {
      await apiPost<WorkoutPlan>(`/workout-plans/${planId}/approve`);
      toast.success('Plan approved');
      plan.reload();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  if (plan.loading && !plan.data) {
    return (
      <Card>
        <LoadingState label="Loading the plan" />
      </Card>
    );
  }

  if (plan.error) {
    return (
      <div>
        <BackLink />
        <Card>
          <ErrorState message={plan.error} onRetry={plan.reload} />
        </Card>
      </div>
    );
  }

  if (!plan.data) return null;

  const data = plan.data;
  const memberName =
    members.data?.find((member) => member.id === data.memberId)?.fullName ??
    `Member ${shortId(data.memberId)}`;

  const byDay = new Map<number, typeof data.exercises>();
  for (const exercise of data.exercises ?? []) {
    const list = byDay.get(exercise.day) ?? [];
    list.push(exercise);
    byDay.set(exercise.day, list);
  }
  const days = [...byDay.entries()].sort((a, b) => a[0] - b[0]);

  return (
    <div>
      <BackLink />

      <PageHeader
        title={`${humanize(data.goal)} plan`}
        description={`${memberName} · ${data.daysPerWeek} days a week · created ${formatDate(data.createdAt)}`}
        actions={
          <>
            <Link
              to={`/members/${data.memberId}/progress`}
              state={{ name: memberName }}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-surface-300 bg-surface-0 px-4 text-sm font-medium text-ink-700 hover:bg-surface-50"
            >
              <TrendingUp aria-hidden className="size-4" />
              Progress
            </Link>
            {data.status === 'DRAFT' ? (
              <Button onClick={approve}>
                <BadgeCheck aria-hidden className="size-4" />
                Approve plan
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge tone={statusTone(data.status)}>{humanize(data.status)}</Badge>
        <span className="text-sm text-ink-600">
          {data.exercises?.length ?? 0} exercises across {days.length}{' '}
          {days.length === 1 ? 'day' : 'days'}
        </span>
        {data.approvedAt ? (
          <span className="text-sm text-ink-600">Approved {formatDate(data.approvedAt)}</span>
        ) : null}
      </div>

      {days.length === 0 ? (
        <Card>
          <EmptyState
            title="This plan has no exercises"
            description="The generator returned an empty plan. Generate a new one for this member."
            action={
              <Button variant="secondary" onClick={() => navigate('/workout-plans')}>
                Back to plans
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {days.map(([day, exercises]) => (
            <Card key={day}>
              <CardHeader
                title={`Day ${day}`}
                description={`${exercises?.length ?? 0} exercises`}
              />
              <ol className="divide-y divide-surface-200">
                {(exercises ?? []).map((exercise) => (
                  <li
                    key={exercise.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-100 text-xs font-medium text-ink-600">
                        {exercise.position}
                      </span>
                      <span className="truncate text-sm text-ink-800">{exercise.name}</span>
                    </div>
                    <span className="shrink-0 text-xs text-ink-500">
                      {exercise.sets} × {exercise.reps}
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      )}

      <p className="mt-4 text-xs text-ink-500">
        Generated by the server's local catalogue (engine: {data.engine}).
      </p>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/workout-plans"
      className={cx(
        'mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900'
      )}
    >
      <ArrowLeft aria-hidden className="size-4" />
      Workout plans
    </Link>
  );
}
