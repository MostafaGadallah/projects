import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthContext';
import type { StudentAttendanceRow, StudentAttendanceStatus } from '../../api/types';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { notify } from '../../lib/dialogs';
import { messageOf, useApi } from '../../lib/useApi';
import { counted, CHANGES, plural, REGISTRATIONS } from '../../lib/plural';
import { colors, font, radius, spacing } from '../../theme';

const STATES: { value: StudentAttendanceStatus; label: string; tone: string }[] = [
  { value: 'present', label: 'حاضر', tone: colors.success },
  { value: 'late', label: 'متأخر', tone: colors.warning },
  { value: 'absent', label: 'غايب', tone: colors.danger }
];

// The teacher marks the class once, here: one row per student, one tap per
// student who was not simply present. Everything is saved in a single request,
// so a class of forty is two taps and one button.
export function StudentAttendanceScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const sessionId: number = route.params?.sessionId;
  const roster = useApi(() => api.attendance.roster(sessionId), [sessionId]);
  // An absence is the office's call, so the other roles do not get the button
  // that would be refused by the server anyway.
  const { me } = useAuth();
  const canRecordAbsence = me?.access.scope === 'all';

  const [draft, setDraft] = useState<Record<number, StudentAttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (!roster.data) return;
    const next: Record<number, StudentAttendanceStatus> = {};
    for (const student of roster.data.students) {
      if (student.status) next[student.student_id] = student.status;
    }
    setDraft(next);
  }, [roster.data]);

  const students = roster.data?.students ?? [];
  const marked = students.filter((student) => draft[student.student_id] !== undefined).length;
  const changed = useMemo(
    () =>
      students.filter((student) => {
        const current = draft[student.student_id];
        return current !== undefined && current !== student.status;
      }),
    [students, draft]
  );

  function setStatus(studentId: number, status: StudentAttendanceStatus) {
    setDraft((previous) => ({ ...previous, [studentId]: status }));
  }

  function markAllPresent() {
    const next: Record<number, StudentAttendanceStatus> = {};
    for (const student of students) next[student.student_id] = 'present';
    setDraft(next);
  }

  async function save() {
    setError(undefined);
    const records = students
      .filter((student) => draft[student.student_id] !== undefined)
      .map((student) => ({
        student_id: student.student_id,
        status: draft[student.student_id],
        minutes_late: student.minutes_late ?? 0
      }));
    if (records.length === 0) {
      setError('حدد حالة طالب واحد على الأقل.');
      return;
    }
    setSaving(true);
    try {
      await api.attendance.markStudents(sessionId, records);
      roster.reload();
      notify('اتسجل الحضور', `اتسجل حضور ${records.length} طالب في الحصة دي.`);
      navigation.goBack();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  function renderStudent({ item }: { item: StudentAttendanceRow }) {
    const current = draft[item.student_id];
    return (
      <View style={styles.row}>
        <View style={styles.who}>
          <Text style={styles.name} numberOfLines={1}>
            {item.full_name}
          </Text>
          <Text style={styles.code}>{item.student_code}</Text>
        </View>
        <View style={styles.states}>
          {STATES.filter((state) => canRecordAbsence || state.value !== 'absent').map((state) => {
            const active = current === state.value;
            return (
              <Pressable
                key={state.value}
                onPress={() => setStatus(item.student_id, state.value)}
                style={[styles.state, active && { backgroundColor: state.tone, borderColor: state.tone }]}
                accessibilityLabel={`${state.label} ${item.full_name}`}
              >
                <Text style={[styles.stateLabel, active && styles.stateLabelActive]}>{state.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <Screen>
      <AppBar
        title="حضور الطلاب"
        subtitle={
          roster.data
            ? `${roster.data.class_name ?? 'من غير فصل'} · ${marked} من ${students.length} ${plural(
                students.length,
                REGISTRATIONS
              )}`
            : undefined
        }
        onBack={() => navigation.goBack()}
      />
      {error ? <ErrorNotice message={error} /> : null}
      {roster.error ? <ErrorNotice message={roster.error} onRetry={roster.reload} /> : null}
      {roster.loading && !roster.data ? <Loading /> : null}

      {roster.data && students.length === 0 ? (
        <Card>
          <Text style={styles.empty}>الحصة دي مش مربوطة بفصل، أو الفصل لسه مفيش فيه طلاب.</Text>
        </Card>
      ) : null}

      {students.length > 0 ? (
        <>
          <Card>
            <View style={styles.summaryRow}>
              <Text style={styles.summary}>
                {`${marked} من ${students.length} ${plural(students.length, REGISTRATIONS)}`}
              </Text>
              <Button title="الكل حاضر" variant="secondary" small onPress={markAllPresent} />
            </View>
          </Card>
          <Card>
            <FlatList
              data={students}
              keyExtractor={(student) => String(student.student_id)}
              renderItem={renderStudent}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.divider} />}
            />
          </Card>
          <Button
            title={changed.length > 0 ? `احفظ ${counted(changed.length, CHANGES)}` : 'احفظ الحضور'}
            onPress={save}
            loading={saving}
            fullWidth
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  who: { flex: 1, marginEnd: spacing.sm },
  name: { fontSize: font.body, fontWeight: '600', color: colors.text },
  code: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  states: { flexDirection: 'row' },
  state: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    marginStart: spacing.xs
  },
  stateLabel: { fontSize: font.small, color: colors.textMuted, fontWeight: '600' },
  stateLabelActive: { color: colors.textInverse },
  divider: { height: 1, backgroundColor: colors.border },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summary: { fontSize: font.body, fontWeight: '600', color: colors.text },
  empty: { fontSize: font.small, color: colors.textMuted, lineHeight: 19 }
});
