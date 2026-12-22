import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge, type Tone } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { Select } from '../../components/Select';
import { ErrorNotice, Loading } from '../../components/States';
import { dateTimeLabel, money, parseMoneyToCents, shortDate } from '../../lib/format';
import { invoiceStatusLabel, paymentMethodLabel } from '../../lib/labels';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const STATUS_TONE: Record<string, Tone> = { unpaid: 'warning', partial: 'info', paid: 'success', void: 'neutral' };
const METHODS = [
  { label: 'كاش', value: 'cash' },
  { label: 'تحويل بنكي', value: 'bank_transfer' },
  { label: 'بطاقة', value: 'card' },
  { label: 'طريقة تانية', value: 'other' }
];

export function InvoiceDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { can } = useAuth();
  const invoiceId: number = route.params.invoiceId;
  const manage = can('invoices.manage');

  const invoice = useApi(() => api.finance.invoice(invoiceId), [invoiceId]);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const data = invoice.data;

  async function pay() {
    const cents = parseMoneyToCents(amount);
    if (!cents) {
      setError('اكتب المبلغ المستلم، مثال 6500 أو 6500.50');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await api.finance.pay(invoiceId, { amount_cents: cents, method, reference: reference.trim() || undefined });
      setAmount('');
      setReference('');
      invoice.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title="فاتورة" onBack={() => navigation.goBack()} />
      {invoice.error ? <ErrorNotice message={invoice.error} onRetry={invoice.reload} /> : null}
      {invoice.loading && !data ? <Loading /> : null}

      {data ? (
        <>
          <Card>
            <View style={styles.head}>
              <Text style={styles.title}>{data.title}</Text>
              <Badge label={invoiceStatusLabel(data.status)} tone={STATUS_TONE[data.status] ?? 'neutral'} />
            </View>
            <Text style={styles.student}>
              {data.student} · {data.student_code}
            </Text>
            <View style={styles.moneyRow}>
              <View style={styles.moneyCell}>
                <Text style={styles.moneyLabel}>المبلغ</Text>
                <Text style={styles.moneyValue}>{money(data.amount, data.currency)}</Text>
              </View>
              <View style={styles.moneyCell}>
                <Text style={styles.moneyLabel}>المدفوع</Text>
                <Text style={styles.moneyValue}>{money(data.paid, data.currency)}</Text>
              </View>
              <View style={styles.moneyCell}>
                <Text style={styles.moneyLabel}>الباقي</Text>
                <Text style={[styles.moneyValue, data.balance_cents > 0 && styles.owed]}>
                  {money(data.balance, data.currency)}
                </Text>
              </View>
            </View>
            <KeyValue label="الاستحقاق" value={shortDate(data.due_date)} />
            {data.base_amount_cents && data.base_amount_cents > data.amount_cents ? (
              <KeyValue
                label="قبل الخصم"
                value={`${money(data.base_amount_cents / 100, data.currency)} · الخصم ${money(
                  (data.base_amount_cents - data.amount_cents) / 100,
                  data.currency
                )}`}
              />
            ) : null}
          </Card>

          {manage && data.fee_id ? (
            <Button
              title="خصم على الفاتورة"
              variant="secondary"
              onPress={() =>
                navigation.navigate('Adjustment', {
                  feeId: data.fee_id,
                  studentId: data.student_id,
                  studentName: data.student,
                  baseCents: data.base_amount_cents ?? data.amount_cents,
                  currency: data.currency
                })
              }
              fullWidth
            />
          ) : null}

          {error ? <ErrorNotice message={error} /> : null}

          {manage && data.status !== 'void' && data.balance_cents > 0 ? (
            <>
              <SectionHeader title="سجل دفعة" />
              <Card>
                <Field
                  label="المبلغ المستلم (ج.م)"
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder={String(data.balance)}
                  helper={`الباقي: ${money(data.balance, data.currency)}`}
                />
                <Select label="طريقة الدفع" options={METHODS} value={method} onChange={setMethod} />
                <Field
                  label="المرجع"
                  value={reference}
                  onChangeText={setReference}
                  placeholder="رقم الإيصال أو التحويل"
                />
                <Button title="احفظ الدفعة" onPress={pay} loading={busy} fullWidth />
              </Card>
            </>
          ) : null}

          <SectionHeader title="المدفوعات" />
          <Card>
            {(data.payments ?? []).length === 0 ? (
              <Text style={styles.muted}>لسه مفيش مدفوعات.</Text>
            ) : (
              data.payments.map((payment, index, all) => (
                <ListRow
                  key={payment.id}
                  title={money(payment.amount, data.currency)}
                  subtitle={`${paymentMethodLabel(payment.method)} · ${dateTimeLabel(payment.paid_at)}`}
                  meta={payment.reference ? `مرجع ${payment.reference}` : payment.recorded_by ? `سجلها ${payment.recorded_by}` : undefined}
                  last={index === all.length - 1}
                />
              ))
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { fontSize: font.h3, fontWeight: '700', color: colors.text, flex: 1, paddingRight: spacing.md },
  student: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  moneyRow: { flexDirection: 'row', marginTop: spacing.lg, marginBottom: spacing.sm },
  moneyCell: { flex: 1 },
  moneyLabel: {
    fontSize: font.tiny,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '700'
  },
  moneyValue: { fontSize: font.body, fontWeight: '700', color: colors.text, marginTop: 2 },
  owed: { color: colors.accent },
  muted: { fontSize: font.small, color: colors.textMuted }
});
