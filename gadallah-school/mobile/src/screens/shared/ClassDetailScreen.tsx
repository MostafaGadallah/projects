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
import { enrollmentStatusLabel } from '../../lib/labels';
import { messageOf, useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function ClassDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const classId: number = route.params.classId;
  const { me, can } = useAuth();

  // A floor supervisor follows the classes assigned to them, roster included;
  // a parent sees their own child, not every child in the room.
  const staff = ['all', 'classes', 'assigned'].includes(me?.access.scope ?? '');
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
      setError('اختار المادة الأول.');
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
      setNotice('المادة اتضافت للفصل.');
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
      setError('اختار الطالب الأول.');
      return;
    }
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    try {
      await api.classes.enrol(classId, studentId);
      setNotice('الطالب اتسجل في الفصل.');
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
      <AppBar title={data?.name ?? route.params?.title ?? 'فصل'} onBack={() => navigation.goBack()} />
      {klass.error ? <ErrorNotice message={klass.error} onRetry={klass.reload} /> : null}
      {klass.loading && !data ? <Loading /> : null}

      {data ? (
        <>
          <Card>
            <KeyValue label="السنة الدراسية" value={data.academic_year} />
            <KeyValue label="القاعة" value={data.room ?? '-'} />
            <KeyValue label="مدرس الفصل" value={data.homeroom_teacher ?? 'مش محدد'} />
            <KeyValue label="الطلاب" value={`${data.student_count} من ${data.capacity}`} strong />
          </Card>

          <Button
            title="مواد الفصل ده"
            variant="secondary"
            onPress={() => navigation.navigate('ClassMaterials', { classId })}
          />

          <SectionHeader title="المواد" />
          <Card>
            {(data.subjects ?? []).length === 0 ? (
              <Text style={styles.muted}>مفيش مواد متسجلة لسه.</Text>
            ) : (
              (data.subjects ?? []).map((subject, index, all) => (
                <ListRow
                  key={subject.id}
                  title={subject.subject}
                  subtitle={subject.teacher ? `المدرس: ${subject.teacher}` : 'من غير مدرس'}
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
              <SectionHeader title="ضيف مادة" />
              <Card>
                <Select
                  label="المادة"
                  placeholder="اختار المادة"
                  options={(subjects.data ?? []).map((subject) => ({
                    label: `${subject.name} (${subject.code})`,
                    value: subject.id
                  }))}
                  value={subjectId}
                  onChange={setSubjectId}
                />
                <Select
                  label="المدرس"
                  placeholder="مين بيدرّسها؟"
                  options={(teachers.data ?? []).map((teacher) => ({
                    label: teacher.full_name,
                    value: teacher.teacher_id,
                    hint: teacher.specialization ?? undefined
                  }))}
                  value={teacherId}
                  onChange={setTeacherId}
                />
                <Field label="حصص في الأسبوع" value={periods} onChangeText={setPeriods} keyboardType="number-pad" />
                <Button title="ضيف للفصل" onPress={addSubject} loading={busy} fullWidth />
              </Card>

              <SectionHeader title="سجل طالب" />
              <Card>
                <Select
                  label="الطالب"
                  placeholder="اختار الطالب"
                  options={(students.data?.students ?? []).map((student) => ({
                    label: student.full_name,
                    value: student.student_id,
                    hint: student.class_name ? `Currently in ${student.class_name}` : student.student_code
                  }))}
                  value={studentId}
                  onChange={setStudentId}
                />
                <Button title="سجله في الفصل" variant="secondary" onPress={enrol} loading={busy} fullWidth />
              </Card>
            </>
          ) : null}

          {staff ? (
            <>
              <SectionHeader title="الطلاب" />
              <Card>
                {roster.loading && !roster.data ? <Loading /> : null}
                {(roster.data ?? []).length === 0 ? <Text style={styles.muted}>مفيش طلاب متسجلين لسه.</Text> : null}
                {(roster.data ?? []).map((student, index, all) => (
                  <ListRow
                    key={student.student_id}
                    title={student.full_name}
                    subtitle={student.student_code}
                    right={<Badge label={enrollmentStatusLabel(student.status)} tone={student.status === 'active' ? 'success' : 'neutral'} />}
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
