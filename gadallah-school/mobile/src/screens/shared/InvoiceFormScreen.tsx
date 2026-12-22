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

const TITLES = ['Term 2 tuition', 'Bus subscription', 'Books and uniform', 'Lab fee', 'Exam fee'];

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
    if (!studentId) return setError('Choose the student this invoice is for.');
    const cents = parseMoneyToCents(amount);
    if (!cents || cents <= 0) return setError('Write the amount in Egyptian pounds, like 2500 or 2500.50.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return setError('Use a due date like 2026-12-20.');

    setBusy(true);
    try {
      await api.finance.createInvoice({
        student_id: studentId,
        title: title.trim() || 'School fees',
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
      <AppBar title="New invoice" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <Select
          label="Student"
          placeholder="Who is being billed?"
          options={(students.data?.students ?? []).map((student) => ({
            label: student.full_name,
            value: student.student_id,
            hint: `${student.student_code} - ${student.class_name ?? 'no class'}`
          }))}
          value={studentId}
          onChange={setStudentId}
        />
        <Field label="What for" value={title} onChangeText={setTitle} placeholder="Term 2 tuition" />
        <View style={styles.suggestions}>
          {TITLES.map((option) => (
            <Text key={option} onPress={() => setTitle(option)} style={styles.suggestion}>
              {option}
            </Text>
          ))}
        </View>
        <Field
          label="Amount in EGP"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="2500"
          helper="Pounds and piastres. The parent sees it split into what is paid and what is left."
        />
        <Field
          label="Due date"
          value={dueDate}
          onChangeText={setDueDate}
          placeholder={todayISO()}
          helper="Anything unpaid after this date shows as overdue."
        />
      </Card>

      <Button title="Create the invoice" onPress={create} loading={busy} fullWidth />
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
