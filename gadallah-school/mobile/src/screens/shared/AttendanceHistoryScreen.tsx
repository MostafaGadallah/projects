import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import type { StudentAttendanceHistoryRow, StudentAttendanceStatus } from '../../api/types';
import { AppBar } from '../../components/AppBar';
import { Badge, type Tone } from '../../components/Badge';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { shortDate, timeRange } from '../../lib/format';
import { counted, SESSIONS } from '../../lib/plural';
import { useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const STATE: Record<StudentAttendanceStatus, { label: string; tone: Tone }> = {
  present: { label: 'حاضر', tone: 'success' },
  late: { label: 'متأخر', tone: 'warning' },
  absent: { label: 'غايب', tone: 'danger' },
  excused: { label: 'بعذر', tone: 'info' }
};

// A student reads their own record, a parent their child's. Read-only on
// purpose: correcting a day is the teacher's or the office's job, not theirs.
export function AttendanceHistoryScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const studentId: number | undefined = route.params?.studentId;
  const name: string | undefined = route.params?.name;

  const history = useApi(
    () => (studentId ? api.attendance.studentAttendance(studentId) : Promise.resolve([])),
    [studentId]
  );

  const rows = useMemo(() => history.data ?? [], [history.data]);

  // Only the days the calendar calls school days count. A session that landed
  // on a Friday or a closed day stays in the list but never becomes an absence.
  const counted_ = useMemo(() => rows.filter((row) => row.counts), [rows]);
  const skipped = rows.length - counted_.length;

  const totals = useMemo(() => {
    const empty: Record<StudentAttendanceStatus, number> = { present: 0, late: 0, absent: 0, excused: 0 };
    for (const row of counted_) empty[row.status] = (empty[row.status] ?? 0) + 1;
    return empty;
  }, [counted_]);

  // One section per subject: the session carries the subject it was taught in.
  const bySubject = useMemo(() => {
    const groups = new Map<string, StudentAttendanceHistoryRow[]>();
    for (const row of rows) {
      const key = row.label || row.class_name || 'حصة';
      const list = groups.get(key) ?? [];
      list.push(row);
      groups.set(key, list);
    }
    return [...groups.entries()];
  }, [rows]);

  return (
    <Screen>
      <AppBar
        title={name ? `حضور ${name}` : 'حضوري'}
        subtitle={rows.length ? `${counted_.length ? counted(counted_.length, SESSIONS) : 'مفيش'} محسوبة` : undefined}
        onBack={() => navigation.goBack()}
      />

      {history.error ? <ErrorNotice message={history.error} onRetry={history.reload} /> : null}
      {history.loading && !history.data ? <Loading /> : null}

      {!history.loading && rows.length === 0 ? (
        <EmptyState title="لسه مفيش حضور متسجل" message="الحضور بيظهر هنا أول ما المدرس يسجل الحصة." />
      ) : null}

      {rows.length > 0 ? (
        <>
          <Card>
            <KeyValue label="حاضر" value={String(totals.present)} strong />
            <KeyValue label="متأخر" value={String(totals.late)} />
            <KeyValue label="غايب" value={String(totals.absent)} />
            <KeyValue label="بعذر" value={String(totals.excused)} />
          </Card>

          <Card muted>
            <Text style={styles.note}>
              الغياب بيتحسب على أيام الدراسة بس. اليوم اللي المدرسة مقفولة فيه أو مش يوم دراسي بيتسجل
              في الحضور لكن مش بيتحسب غياب.
              {skipped > 0 ? ` فيه ${counted(skipped, SESSIONS)} من دي في القايمة تحت.` : ''}
            </Text>
          </Card>

          {bySubject.map(([subject, list]) => (
            <View key={subject}>
              <SectionHeader title={subject} />
              <Card>
                {list.map((row, index) => {
                  const state = STATE[row.status];
                  // The badge already says present or absent, so the line under
                  // the date only carries what the badge cannot: how late, why
                  // excused, or that the day does not count at all.
                  const detail = !row.counts
                    ? `${state.label} · يوم مش دراسي، مش محسوب`
                    : row.status === 'late' && row.minutes_late
                      ? `متأخر ${row.minutes_late} دقيقة`
                      : row.status === 'excused' && row.note
                        ? row.note
                        : undefined;
                  return (
                    <ListRow
                      key={row.session_id}
                      title={shortDate(row.session_date)}
                      subtitle={detail}
                      meta={timeRange(row.opens_at, row.closes_at)}
                      right={
                        row.counts ? (
                          <Badge label={state.label} tone={state.tone} />
                        ) : (
                          <Badge label="مش محسوب" tone="neutral" />
                        )
                      }
                      last={index === list.length - 1}
                    />
                  );
                })}
              </Card>
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: font.small, color: colors.textMuted, lineHeight: 20 }
});
