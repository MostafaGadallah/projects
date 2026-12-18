import { Link, useLocation, useParams } from 'react-router';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft } from 'lucide-react';
import { apiGet, apiList } from '../lib/api';
import { useResource } from '../lib/useResource';
import type { Measurement, Member, Page, Trend } from '../lib/types';
import { formatDate, shortId } from '../lib/format';
import { Card, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader, cx } from '../components/ui';

export function ProgressPage() {
  const { memberId = '' } = useParams();
  const location = useLocation();
  const stateName = (location.state as { name?: string } | null)?.name;

  // Staff can read the member record; a coach account cannot, so the name is
  // whatever the previous screen passed or the short id.
  const member = useResource<Member | null>(async () => {
    try {
      return await apiGet<Member>(`/members/${memberId}`);
    } catch {
      return null;
    }
  }, [memberId]);

  const trend = useResource<{ memberId: string; trends: Trend[] }>(
    () => apiGet<{ memberId: string; trends: Trend[] }>(`/progress/members/${memberId}/trend`),
    [memberId]
  );
  const measurements = useResource<Page<Measurement>>(
    () => apiList<Measurement>(`/progress/members/${memberId}`, { limit: 50 }),
    [memberId]
  );

  const name = member.data?.fullName ?? stateName ?? `Member ${shortId(memberId)}`;

  const series = [...(measurements.data?.items ?? [])]
    .reverse()
    .map((item) => ({ date: formatDate(item.measuredAt), weight: item.weightKg }));

  const hasReadings = (trend.data?.trends ?? []).some((item) => item.readings > 0);

  const labelFor = (metric: Trend['metric']) =>
    metric === 'weightKg' ? 'Weight' : metric === 'bodyFatPct' ? 'Body fat' : 'Waist';
  const unitFor = (metric: Trend['metric']) =>
    metric === 'weightKg' ? ' kg' : metric === 'waistCm' ? ' cm' : '%';

  return (
    <div>
      <Link
        to="/members"
        className={cx(
          'mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink-600 hover:text-ink-900'
        )}
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back
      </Link>

      <PageHeader title="Progress" description={name} />

      {trend.loading && !trend.data ? (
        <Card>
          <LoadingState label="Loading progress" />
        </Card>
      ) : trend.error ? (
        <Card>
          <ErrorState message={trend.error} onRetry={trend.reload} />
        </Card>
      ) : !hasReadings ? (
        <Card>
          <EmptyState
            title="No measurements recorded"
            description="Measurements are recorded from the member's page. Once there is one, the trend shows here."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {trend.data?.trends.map((item) => (
              <Card key={item.metric} className="p-4">
                <p className="text-xs font-medium tracking-wide text-ink-500 uppercase">
                  {labelFor(item.metric)}
                </p>
                <p className="mt-1 text-xl font-semibold text-ink-900">
                  {item.last === null ? '—' : `${item.last}${unitFor(item.metric)}`}
                </p>
                <p className="mt-0.5 text-xs text-ink-500">
                  {item.readings === 0
                    ? 'No readings'
                    : `${item.readings} ${item.readings === 1 ? 'reading' : 'readings'}${
                        item.change === null
                          ? ''
                          : ` · ${item.change > 0 ? '+' : ''}${item.change}${unitFor(item.metric)} since the first`
                      }`}
                </p>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader title="Weight over time" description="Every measurement on record" />
            {measurements.loading && !measurements.data ? (
              <LoadingState label="Loading measurements" />
            ) : measurements.error ? (
              <ErrorState message={measurements.error} onRetry={measurements.reload} />
            ) : series.length > 0 ? (
              <div className="h-64 p-2 sm:p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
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
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No measurements yet"
                description="Measurements are recorded from the member's page."
              />
            )}
          </Card>

          <Card>
            <CardHeader title="Readings" />
            {measurements.data && measurements.data.items.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      {['Date', 'Weight', 'Body fat', 'Waist'].map((column) => (
                        <th
                          key={column}
                          scope="col"
                          className="border-b border-surface-200 bg-surface-50 px-4 py-2 text-xs font-semibold tracking-wide text-ink-500 uppercase"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {measurements.data.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5 text-ink-700">{formatDate(item.measuredAt)}</td>
                        <td className="px-4 py-2.5 text-ink-700">{item.weightKg} kg</td>
                        <td className="px-4 py-2.5 text-ink-700">
                          {item.bodyFatPct === null ? '—' : `${item.bodyFatPct}%`}
                        </td>
                        <td className="px-4 py-2.5 text-ink-700">
                          {item.waistCm === null ? '—' : `${item.waistCm} cm`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="Nothing recorded yet" />
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
