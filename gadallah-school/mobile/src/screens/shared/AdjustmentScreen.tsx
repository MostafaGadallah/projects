import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice } from '../../components/States';
import { money, parseMoneyToCents } from '../../lib/format';
import { messageOf } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

type Kind = 'amount' | 'percent';

const KINDS: { label: string; value: Kind }[] = [
  { label: 'مبلغ ثابت', value: 'amount' },
  { label: 'نسبة %', value: 'percent' }
];

// A discount on one student's fee. The original price stays visible next to
// what the family will actually pay, so the office sees what it gave away.
export function AdjustmentScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const feeId: number = route.params?.feeId;
  const studentId: number = route.params?.studentId;
  const studentName: string = route.params?.studentName ?? '';
  const baseCents: number = route.params?.baseCents ?? 0;
  const currency: string = route.params?.currency ?? 'EGP';

  const [kind, setKind] = useState<Kind>('percent');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const numeric = Number(value.replace(/[^0-9.]/g, ''));
  const discountCents =
    kind === 'percent' ? Math.round((baseCents * (Number.isFinite(numeric) ? numeric : 0)) / 100) : parseMoneyToCents(value) ?? 0;
  const afterCents = Math.max(0, baseCents - discountCents);

  async function save() {
    setError(undefined);
    if (!numeric) return setError('اكتب قيمة الخصم.');
    setBusy(true);
    try {
      await api.fees.addAdjustment(feeId, {
        student_id: studentId,
        kind,
        value: kind === 'percent' ? Math.round(numeric) : parseMoneyToCents(value) ?? 0,
        reason: reason.trim() || undefined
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
      <AppBar title="خصم على الفاتورة" subtitle={studentName} onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <View style={styles.row}>
          <Text style={styles.label}>السعر الأصلي</Text>
          <Text style={styles.value}>{money(baseCents / 100, currency)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>بعد الخصم</Text>
          <Text style={[styles.value, styles.after]}>{money(afterCents / 100, currency)}</Text>
        </View>
      </Card>

      <Card>
        <Text style={styles.label}>نوع الخصم</Text>
        <Chips options={KINDS} value={kind} onChange={(next) => setKind(next as Kind)} />
        <Field
          label={kind === 'percent' ? 'النسبة %' : 'المبلغ بالجنيه'}
          value={value}
          onChangeText={setValue}
          keyboardType="numbers-and-punctuation"
          placeholder={kind === 'percent' ? '10' : '500'}
        />
        <Field label="السبب" value={reason} onChangeText={setReason} placeholder="خصم أخ" />
      </Card>

      <Button title="احفظ الخصم" onPress={save} loading={busy} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xs },
  label: { fontSize: font.small, color: colors.textMuted },
  value: { fontSize: font.body, fontWeight: '600', color: colors.text },
  after: { color: colors.primary }
});
