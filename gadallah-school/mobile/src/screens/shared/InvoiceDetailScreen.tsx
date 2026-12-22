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
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const STATUS_TONE: Record<string, Tone> = { unpaid: 'warning', partial: 'info', paid: 'success', void: 'neutral' };
const METHODS = [
  { label: 'Cash', value: 'cash' },
  { label: 'Bank transfer', value: 'bank_transfer' },
  { label: 'Card', value: 'card' },
  { label: 'Other', value: 'other' }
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
      setError('Enter the amount received, for example 6500 or 6500.50');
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
      <AppBar title="Invoice" onBack={() => navigation.goBack()} />
      {invoice.error ? <ErrorNotice message={invoice.error} onRetry={invoice.reload} /> : null}
      {invoice.loading && !data ? <Loading /> : null}

      {data ? (
        <>
          <Card>
            <View style={styles.head}>
              <Text style={styles.title}>{data.title}</Text>
              <Badge label={data.status} tone={STATUS_TONE[data.status] ?? 'neutral'} />
            </View>
            <Text style={styles.student}>
              {data.student} · {data.student_code}
            </Text>
            <View style={styles.moneyRow}>
              <View style={styles.moneyCell}>
                <Text style={styles.moneyLabel}>Amount</Text>
                <Text style={styles.moneyValue}>{money(data.amount, data.currency)}</Text>
              </View>
              <View style={styles.moneyCell}>
                <Text style={styles.moneyLabel}>Paid</Text>
                <Text style={styles.moneyValue}>{money(data.paid, data.currency)}</Text>
              </View>
              <View style={styles.moneyCell}>
                <Text style={styles.moneyLabel}>Balance</Text>
                <Text style={[styles.moneyValue, data.balance_cents > 0 && styles.owed]}>
                  {money(data.balance, data.currency)}
                </Text>
              </View>
            </View>
            <KeyValue label="Due" value={shortDate(data.due_date)} />
          </Card>

          {error ? <ErrorNotice message={error} /> : null}

          {manage && data.status !== 'void' && data.balance_cents > 0 ? (
            <>
              <SectionHeader title="Record a payment" />
              <Card>
                <Field
                  label="Amount received (EGP)"
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder={String(data.balance)}
                  helper={`Remaining balance: ${money(data.balance, data.currency)}`}
                />
                <Select label="Method" options={METHODS} value={method} onChange={setMethod} />
                <Field
                  label="Reference"
                  value={reference}
                  onChangeText={setReference}
                  placeholder="Receipt or transfer number"
                />
                <Button title="Save payment" onPress={pay} loading={busy} fullWidth />
              </Card>
            </>
          ) : null}

          <SectionHeader title="Payments" />
          <Card>
            {(data.payments ?? []).length === 0 ? (
              <Text style={styles.muted}>Nothing paid yet.</Text>
            ) : (
              data.payments.map((payment, index, all) => (
                <ListRow
                  key={payment.id}
                  title={money(payment.amount, data.currency)}
                  subtitle={`${payment.method.replace('_', ' ')} · ${dateTimeLabel(payment.paid_at)}`}
                  meta={payment.reference ? `Ref ${payment.reference}` : payment.recorded_by ? `By ${payment.recorded_by}` : undefined}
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
