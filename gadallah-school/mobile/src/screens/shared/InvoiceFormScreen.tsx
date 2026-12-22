import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice } from '../../components/States';
import { Select } from '../../components/Select';
import { isoDayOffset, parseMoneyToCents, todayISO } from '../../lib/format';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const TITLES = ['مصروفات الترم التاني', 'اشتراك الأتوبيس', 'كتب وزي مدرسي', 'رسوم معمل', 'رسوم امتحان'];

export function InvoiceFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const students = useApi(() => api.students.list({ limit: 100 }), []);

  const [studentId, setStudentId] = useState<number | null>(route.params?.studentId ?? null);
  const [title, setTitle] = useState(TITLES[0]);
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(isoDayOffset(14));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function create() {
    setError(undefined);
    if (!studentId) return setError('اختار الطالب اللي الفاتورة ليه.');
    const cents = parseMoneyToCents(amount);
    if (!cents || cents <= 0) return setError('اكتب المبلغ بالجنيه، زي 2500 أو 2500.50.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return setError('تاريخ الاستحقاق زي 2026-12-20.');

    setBusy(true);
    try {
      await api.finance.createInvoice({
        student_id: studentId,
        title: title.trim() || 'مصروفات المدرسة',
        amount_cents: cents,
        due_date: dueDate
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
      <AppBar title="فاتورة جديدة" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <Select
          label="الطالب"
          placeholder="الفاتورة لمين؟"
          options={(students.data?.students ?? []).map((student) => ({
            label: student.full_name,
            value: student.student_id,
            hint: `${student.student_code} - ${student.class_name ?? 'من غير فصل'}`
          }))}
          value={studentId}
          onChange={setStudentId}
        />
        <Field label="الفاتورة عن إيه" value={title} onChangeText={setTitle} placeholder="مصروفات الترم التاني" />
        <View style={styles.suggestions}>
          {TITLES.map((option) => (
            <Text key={option} onPress={() => setTitle(option)} style={styles.suggestion}>
              {option}
            </Text>
          ))}
        </View>
        <Field
          label="المبلغ بالجنيه"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="2500"
          helper="جنيه وقروش. ولي الأمر بيشوف المدفوع والباقي."
        />
        <Field
          label="تاريخ الاستحقاق"
          value={dueDate}
          onChangeText={setDueDate}
          placeholder={todayISO()}
          helper="أي حاجة متدفعتش بعد التاريخ ده تتحسب متأخرة."
        />
      </Card>

      <Button title="اعمل الفاتورة" onPress={create} loading={busy} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -spacing.sm, marginBottom: spacing.md },
  suggestion: {
    fontSize: font.tiny,
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden'
  }
});
