import { Link } from 'react-router';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarCheck,
  CreditCard,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { apiGet, apiList } from '../lib/api';
import { useResource } from '../lib/useResource';
import type { CheckIn, Overview } from '../lib/types';
import { formatDate, formatMoney, formatTime, humanize } from '../lib/format';
import { Button, Card, CardHeader, ErrorState, LoadingState, PageHeader, cx } from '../components/ui';

function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  footer,
}: {
  label: string;
  value: string;
  icon: typeof Users;
  hint?: string;
  footer?: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-ink-500 uppercase">{label}</p>
        <Icon aria-hidden className="size-4 shrink-0 text-ink-400" />
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-ink-900">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-ink-500">{hint}</p> : null}
      {footer ? <div className="mt-2">{footer}</div> : null}
    </Card>
  );
}

export function DashboardPage() {
  const overview = useResource<Overview>(() => apiGet<Overview>('/stats/overview'), []);
  const recent = useResource<CheckIn[]>(
    async () => (await apiList<CheckIn>('/check-ins', { limit: 6 })).items,
    []
  );

  const data = overview.data;
  const revenueChange =
    data && data.revenue.lastMonthCents > 0
      ? Math.round(
          ((data.revenue.thisMonthCents - data.revenue.lastMonthCents) /
            data.revenue.lastMonthCents) *
            100
        )
      : null;

  const statusRows = data
    ? (['ACTIVE', 'PAUSED', 'CANCELLED'] as const).map((status) => ({
        status,
        count: data.members.byStatus[status] ?? 0,
      }))
    : [];

  const chartData = data
    ? [
        { name: 'Last month', total: data.revenue.lastMonthCents / 100 },
        { name: 'This month', total: data.revenue.thisMonthCents / 100 },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={
          data ? `Counted from the live tables at ${formatTime(data.generatedAt)}` : 'Today at the gym'
        }
        actions={
          <Button variant="secondary" onClick={overview.reload} disabled={overview.loading}>
            <RefreshCw aria-hidden className={cx('size-4', overview.loading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {overview.loading && !data ? (
        <Card>
          <LoadingState label="Loading the dashboard" />
        </Card>
      ) : overview.error ? (
        <Card>
          <ErrorState message={overview.error} onRetry={overview.reload} />
        </Card>
      ) : data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Members"
              value={String(data.members.total)}
              icon={Users}
              hint={`${data.members.byStatus.ACTIVE ?? 0} active, ${data.members.byStatus.PAUSED ?? 0} paused`}
            />
            <StatCard
              label="Memberships"
              value={String(data.subscriptions.active)}
              icon={CreditCard}
              hint={
                data.subscriptions.frozen > 0
                  ? `active, ${data.subscriptions.frozen} frozen`
                  : 'active'
              }
            />
            <StatCard
              label="Check-ins"
              value={String(data.checkIns.today)}
              icon={CalendarCheck}
              hint={`today, ${data.checkIns.lastSevenDays} this week`}
            />
            <StatCard
              label="Revenue"
              value={formatMoney(data.revenue.thisMonthCents)}
              icon={Wallet}
              hint={
                data.revenue.refundedThisMonthCents > 0
                  ? `${formatMoney(data.revenue.refundedThisMonthCents)} refunded`
                  : undefined
              }
              footer={
                revenueChange === null ? (
                  <p className="text-xs text-ink-500">
                    Last month: {formatMoney(data.revenue.lastMonthCents)}
                  </p>
                ) : (
                  <p
                    className={cx(
                      'flex items-center gap-1 text-xs font-medium',
                      revenueChange >= 0 ? 'text-success-700' : 'text-danger-600'
                    )}
                  >
                    {revenueChange >= 0 ? (
                      <TrendingUp aria-hidden className="size-3.5" />
                    ) : (
                      <TrendingDown aria-hidden className="size-3.5" />
                    )}
                    {Math.abs(revenueChange)}% vs last month
                  </p>
                )
              }
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title="Revenue"
                description="Paid payments per month, in EGP"
                action={
                  <Link
                    to="/payments"
                    className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700"
                  >
                    Payments
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                }
              />
              <div className="px-2 py-4 sm:px-4">
                {data.revenue.thisMonthCents === 0 && data.revenue.lastMonthCents === 0 ? (
                  <p className="px-2 py-10 text-center text-sm text-ink-500">
                    No payments recorded this month or last month.
                  </p>
                ) : (
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
                        <CartesianGrid stroke="#e3e7eb" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: '#5f6c7b', fontSize: 12 }}
                          axisLine={{ stroke: '#d2d8de' }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: '#5f6c7b', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          width={56}
                        />
                        <Tooltip
                          cursor={{ fill: '#f6f7f8' }}
                          formatter={(value: number) => [`EGP ${value.toLocaleString()}`, 'Paid']}
                          contentStyle={{
                            borderRadius: 8,
                            border: '1px solid #e3e7eb',
                            fontSize: 12,
                          }}
                        />
                        <Bar dataKey="total" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={72} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title="Members by status" />
              <div className="space-y-3 p-4 sm:p-5">
                {statusRows.map((row) => {
                  const share =
                    data.members.total > 0 ? Math.round((row.count / data.members.total) * 100) : 0;
                  return (
                    <div key={row.status}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-ink-700">{humanize(row.status)}</span>
                        <span className="font-medium text-ink-900">{row.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-100">
                        <div
                          className={cx(
                            'h-full rounded-full',
                            row.status === 'ACTIVE'
                              ? 'bg-brand-500'
                              : row.status === 'PAUSED'
                                ? 'bg-warning-500'
                                : 'bg-ink-400'
                          )}
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </div>
                  );
                })}

                <div className="mt-4 rounded-lg border border-surface-200 bg-surface-50 p-3">
                  <p className="text-xs font-medium text-ink-500 uppercase">Ending within 7 days</p>
                  <p className="mt-1 text-lg font-semibold text-ink-900">
                    {data.subscriptions.expiringInSevenDays}
                  </p>
                  <Link
                    to="/memberships?status=ACTIVE"
                    className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700"
                  >
                    Open memberships
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Latest check-ins"
              action={
                <Link
                  to="/check-ins"
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700"
                >
                  All check-ins
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              }
            />
            {recent.loading && !recent.data ? (
              <LoadingState label="Loading check-ins" />
            ) : recent.error ? (
              <ErrorState message={recent.error} onRetry={recent.reload} />
            ) : recent.data && recent.data.length > 0 ? (
              <ul className="divide-y divide-surface-200">
                {recent.data.map((checkIn) => (
                  <li
                    key={checkIn.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {checkIn.member?.fullName ?? 'Member'}
                      </p>
                      <p className="text-xs text-ink-500">
                        {formatDate(checkIn.checkedInAt)} at {formatTime(checkIn.checkedInAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-sm text-ink-500">
                No check-ins recorded yet.
              </p>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
