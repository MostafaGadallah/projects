import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { isoDayOffset, money, parseMoneyToCents } from '../../lib/format';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, radius, spacing } from '../../theme';

type Target = 'grade' | 'bus' | 'list';

const TARGETS: { label: string; value: Target }[] = [
  { label: 'صف دراسي', value: 'grade' },
  { label: 'الباص', value: 'bus' },
  { label: 'قائمة طلاب', value: 'list' }
];

const GRADES = Array.from({ length: 12 }, (_, index) => index + 1);

// A fee is set once and bills everyone it targets. The screen shows what the
// year already carries, so the office does not create the same fee twice.
export function FeeFormScreen() {
  const navigation = useNavigation<any>();
  const fees = useApi(() => api.fees.list(), []);
  const students = useApi(() => api.students.list({ limit: 200 }), []);

  const [title, setTitle] = useState('مصروفات السنة');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(isoDayOffset(14));
  const [target, setTarget] = useState<Target>('grade');
  const [grade, setGrade] = useState(10);
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const existingGrades = useMemo(
    () =>
      (fees.data ?? [])
        .filter((fee) => fee.target_kind === 'grade')
        .map((fee) => fee.target_grade)
        .filter((value): value is number => Boolean(value)),
    [fees.data]
  );

  async function save() {
    setError(undefined);
    const cents = parseMoneyToCents(amount);
    if (!cents) return setError('اكتب المبلغ بالجنيه، زي 5000 أو 5000.50.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return setError('تاريخ الاستحقاق زي 2026-12-20.');
    if (target === 'list' && picked.length === 0) return setError('اختار طالب واحد على الأقل.');
    setBusy(true);
    try {
      await api.fees.create({
        title: title.trim() || 'مصروفات',
        amount_cents: cents,
        due_date: dueDate,
        target_kind: target,
        target_grade: target === 'grade' ? grade : undefined,
        student_ids: target === 'list' ? picked : undefined
      });
      navigation.goBack();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title="رسم جديد" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <Field label="اسم الرسم" value={title} onChangeText={setTitle} placeholder="مصروفات السنة" />
        <Field
          label="المبلغ بالجنيه"
          value={amount}
          onChangeText={setAmount}
          keyboardType="numbers-and-punctuation"
          placeholder="5000"
        />
        <Field label="الاستحقاق" value={dueDate} onChangeText={setDueDate} placeholder="2026-12-20" />
        <SectionHeader title="الرسم على مين؟" />
        <Chips options={TARGETS} value={target} onChange={(value) => setTarget(value as Target)} />
        {target === 'grade' ? (
          <View style={styles.grades}>
            {GRADES.map((value) => {
              const active = value === grade;
              const taken = existingGrades.includes(value);
              return (
                <Pressable
                  key={value}
                  onPress={() => setGrade(value)}
                  style={[styles.grade, active && styles.gradeActive]}
                >
                  <Text style={[styles.gradeLabel, active && styles.gradeLabelActive]}>{value}</Text>
                  {taken ? <Text style={[styles.taken, active && styles.gradeLabelActive]}>عليه رسم</Text> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {target === 'bus' ? (
          <Text style={styles.hint}>الرسم هينزل على المشتركين في الباص، بمبلغ اشتراك كل واحد فيهم.</Text>
        ) : null}
        {target === 'list' ? (
          <View>
            {students.loading && !students.data ? <Loading /> : null}
            {(students.data?.students ?? []).map((student) => {
              const active = picked.includes(student.student_id);
              return (
                <Pressable
                  key={student.student_id}
                  onPress={() =>
                    setPicked((previous) =>
                      previous.includes(student.student_id)
                        ? previous.filter((id) => id !== student.student_id)
                        : [...previous, student.student_id]
                    )
                  }
                  style={[styles.student, active && styles.studentActive]}
                >
                  <Text style={styles.studentName}>{student.full_name}</Text>
                  <Text style={styles.studentMeta}>{student.class_name ?? 'من غير فصل'}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </Card>

      {existingGrades.length > 0 ? (
        <Card>
          <Text style={styles.hint}>
            الصفوف اللي عليها رسم السنة دي: {existingGrades.sort((a, b) => a - b).join(' · ')}. لو ضفت رسم تاني على
            نفس الصف، العيلة هتتحاسب مرتين.
          </Text>
          {(fees.data ?? [])
            .filter((fee) => fee.target_kind === 'grade')
            .map((fee) => (
              <Text key={fee.id} style={styles.existing}>
                {`الصف ${fee.target_grade}: ${fee.title} · ${money(fee.amount_cents / 100, fee.currency)}`}
              </Text>
            ))}
        </Card>
      ) : null}

      <Button title="احفظ الرسم" onPress={save} loading={busy} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grades: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.sm },
  grade: {
    minWidth: 54,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginEnd: spacing.sm,
    marginBottom: spacing.sm
  },
  gradeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  gradeLabel: { fontSize: font.body, fontWeight: '700', color: colors.text },
  gradeLabelActive: { color: colors.textInverse },
  taken: { fontSize: font.tiny, color: colors.warning, marginTop: 2 },
  hint: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, marginTop: spacing.sm },
  existing: { fontSize: font.small, color: colors.text, marginTop: spacing.xs },
  student: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xs
  },
  studentActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  studentName: { fontSize: font.body, color: colors.text, fontWeight: '600' },
  studentMeta: { fontSize: font.small, color: colors.textMuted }
});
