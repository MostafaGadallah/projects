import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { Select } from '../../components/Select';
import { isoDayOffset, money, parseMoneyToCents, shortDate } from '../../lib/format';
import { notify } from '../../lib/dialogs';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

// The bus roster: who is subscribed, for how much, from when. The bus fee bills
// exactly these students at their own subscription price.
export function BusRosterScreen() {
  const navigation = useNavigation<any>();
  const roster = useApi(() => api.bus.list(), []);
  const students = useApi(() => api.students.list({ limit: 200 }), []);
  const fees = useApi(() => api.fees.list({ target_kind: 'bus' }), []);

  const [studentId, setStudentId] = useState<number | null>(null);
  const [amount, setAmount] = useState('3000');
  const [startsOn, setStartsOn] = useState(isoDayOffset(0));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const subscribed = new Set((roster.data ?? []).filter((row) => row.is_active).map((row) => row.student_id));
  const available = (students.data?.students ?? []).filter((student) => !subscribed.has(student.student_id));

  async function add() {
    setError(undefined);
    if (!studentId) return setError('اختار الطالب الأول.');
    const cents = parseMoneyToCents(amount);
    if (!cents) return setError('اكتب قيمة الاشتراك بالجنيه، زي 3000.');
    setBusy(true);
    try {
      await api.bus.upsert({ student_id: studentId, amount_cents: cents, starts_on: startsOn });
      roster.reload();
      setStudentId(null);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setBusy(true);
    try {
      await api.bus.remove(id);
      roster.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function generate(feeId: number) {
    setBusy(true);
    try {
      const result = await api.fees.generate(feeId);
      notify('فواتير الباص', `اتعملت ${result.created} فاتورة، و${result.skipped} كانت موجودة قبل كده.`);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  const rows = (roster.data ?? []).filter((row) => row.is_active);

  return (
    <Screen>
      <AppBar title="مشتركو الباص" subtitle="الاشتراك بينزل على الفاتورة لوحده" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}
      {roster.loading && !roster.data ? <Loading /> : null}

      <Card>
        <SectionHeader title="ضيف مشترك" />
        <Select
          label="الطالب"
          placeholder="اختار طالب"
          options={available.map((student) => ({
            label: student.full_name,
            value: student.student_id,
            hint: student.class_name ?? undefined
          }))}
          value={studentId}
          onChange={setStudentId}
        />
        <Field label="الاشتراك بالجنيه" value={amount} onChangeText={setAmount} keyboardType="numbers-and-punctuation" />
        <Field label="من تاريخ" value={startsOn} onChangeText={setStartsOn} placeholder="2026-12-01" />
        <Button title="ضيف للباص" onPress={add} loading={busy} fullWidth />
      </Card>

      <Card>
        <SectionHeader title={`المشتركين (${rows.length})`} />
        {rows.length === 0 ? <Text style={styles.empty}>مفيش حد مشترك في الباص لسه.</Text> : null}
        {rows.map((row, index) => (
          <ListRow
            key={row.id}
            title={row.student}
            subtitle={`${row.class_name ?? 'من غير فصل'} · من ${shortDate(row.starts_on)}`}
            meta={money(row.amount_cents / 100, 'EGP')}
            right={
              <Button title="شيل" small variant="secondary" onPress={() => remove(row.student_id)} loading={busy} />
            }
            last={index === rows.length - 1}
          />
        ))}
      </Card>

      {(fees.data ?? []).length > 0 ? (
        <Card>
          <SectionHeader title="فواتير الباص" />
          {(fees.data ?? []).map((fee) => (
            <ListRow
              key={fee.id}
              title={fee.title}
              subtitle={`${fee.invoice_count} فاتورة · ${fee.unpaid_count} لسه متدفعتش`}
              meta={money(fee.amount_cents / 100, fee.currency)}
              right={<Button title="اعمل الفواتير" small onPress={() => generate(fee.id)} loading={busy} />}
              last={fee.id === (fees.data ?? [])[(fees.data ?? []).length - 1].id}
            />
          ))}
        </Card>
      ) : (
        <Text style={styles.empty}>مفيش رسم باص متسجل. شؤون الطلبة تعمله من شاشة الرسوم.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, marginBottom: spacing.md }
});
