import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { Select } from '../../components/Select';
import { messageOf, useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function ClassDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const classId: number = route.params.classId;
  const { me, can } = useAuth();

  const staff = me?.access.scope === 'all' || me?.access.scope === 'classes';
  const canManage = can('academic.manage');

  const klass = useApi(() => api.classes.get(classId), [classId]);
  const roster = useApi(() => (staff ? api.classes.students(classId) : Promise.resolve([])), [classId, staff]);
  const subjects = useApi(() => (canManage ? api.subjects.list() : Promise.resolve([])), [canManage]);
  const teachers = useApi(() => (canManage ? api.teachers.list() : Promise.resolve([])), [canManage]);
  const students = useApi(
    () => (canManage ? api.students.list({ limit: 100 }) : Promise.resolve({ students: [], total: 0 })),
    [canManage]
  );

  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [periods, setPeriods] = useState('3');
  const [studentId, setStudentId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  useRefreshOnFocus(klass.reload);

  const data = klass.data;

  async function addSubject() {
    if (!subjectId) {
      setError('Choose a subject first.');
      return;
    }
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    try {
      await api.classes.assignSubject(classId, {
        subject_id: subjectId,
        teacher_id: teacherId ?? undefined,
        periods_per_week: Number(periods) || 3
      });
      setNotice('Subject added to this class.');
      setSubjectId(null);
      setTeacherId(null);
      klass.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function enrol() {
    if (!studentId) {
      setError('Choose a student first.');
      return;
    }
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    try {
      await api.classes.enrol(classId, studentId);
      setNotice('Student enrolled.');
      setStudentId(null);
      klass.reload();
      roster.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={klass.loading} onRefresh={klass.reload} tintColor={colors.primary} />}
    >
      <AppBar title={data?.name ?? route.params?.title ?? 'Class'} onBack={() => navigation.goBack()} />
      {klass.error ? <ErrorNotice message={klass.error} onRetry={klass.reload} /> : null}
      {klass.loading && !data ? <Loading /> : null}

      {data ? (
        <>
          <Card>
            <KeyValue label="Academic year" value={data.academic_year} />
            <KeyValue label="Room" value={data.room ?? '-'} />
            <KeyValue label="Homeroom teacher" value={data.homeroom_teacher ?? 'Not set'} />
            <KeyValue label="Students" value={`${data.student_count} of ${data.capacity}`} strong />
          </Card>

          <Button
            title="Materials for this class"
            variant="secondary"
            onPress={() => navigation.navigate('Materials', { classId })}
          />

          <SectionHeader title="Subjects" />
          <Card>
            {(data.subjects ?? []).length === 0 ? (
              <Text style={styles.muted}>No subjects assigned yet.</Text>
            ) : (
              (data.subjects ?? []).map((subject, index, all) => (
                <ListRow
                  key={subject.id}
                  title={subject.subject}
                  subtitle={subject.teacher ? `Teacher: ${subject.teacher}` : 'No teacher assigned'}
                  meta={`${subject.code} · ${subject.periods_per_week} periods a week`}
                  last={index === all.length - 1}
                />
              ))
            )}
          </Card>

          {error ? <ErrorNotice message={error} /> : null}
          {notice ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          {canManage ? (
            <>
              <SectionHeader title="Add a subject" />
              <Card>
                <Select
                  label="Subject"
                  placeholder="Choose a subject"
                  options={(subjects.data ?? []).map((subject) => ({
                    label: `${subject.name} (${subject.code})`,
                    value: subject.id
                  }))}
                  value={subjectId}
                  onChange={setSubjectId}
                />
                <Select
                  label="Teacher"
                  placeholder="Who teaches it?"
                  options={(teachers.data ?? []).map((teacher) => ({
                    label: teacher.full_name,
                    value: teacher.teacher_id,
                    hint: teacher.specialization ?? undefined
                  }))}
                  value={teacherId}
                  onChange={setTeacherId}
                />
                <Field label="Periods a week" value={periods} onChangeText={setPeriods} keyboardType="number-pad" />
                <Button title="Add to class" onPress={addSubject} loading={busy} fullWidth />
              </Card>

              <SectionHeader title="Enrol a student" />
              <Card>
                <Select
                  label="Student"
                  placeholder="Choose a student"
                  options={(students.data?.students ?? []).map((student) => ({
                    label: student.full_name,
                    value: student.student_id,
                    hint: student.class_name ? `Currently in ${student.class_name}` : student.student_code
                  }))}
                  value={studentId}
                  onChange={setStudentId}
                />
                <Button title="Enrol in this class" variant="secondary" onPress={enrol} loading={busy} fullWidth />
              </Card>
            </>
          ) : null}

          {staff ? (
            <>
              <SectionHeader title="Students" />
              <Card>
                {roster.loading && !roster.data ? <Loading /> : null}
                {(roster.data ?? []).length === 0 ? <Text style={styles.muted}>No students enrolled yet.</Text> : null}
                {(roster.data ?? []).map((student, index, all) => (
                  <ListRow
                    key={student.student_id}
                    title={student.full_name}
                    subtitle={student.student_code}
                    right={<Badge label={student.status} tone={student.status === 'active' ? 'success' : 'neutral'} />}
                    last={index === all.length - 1}
                  />
                ))}
              </Card>
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.textMuted, fontSize: font.small },
  notice: { backgroundColor: colors.successSoft, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md },
  noticeText: { color: colors.success, fontSize: font.small, fontWeight: '600' }
});
