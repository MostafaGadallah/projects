import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import type { Fee, Invoice } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge, type Tone } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { StatTile } from '../../components/StatTile';
import { money, shortDate } from '../../lib/format';
import { invoiceStatusLabel } from '../../lib/labels';
import { messageOf, useApi, useRefreshOnFocus } from '../../lib/useApi';
import { notify } from '../../lib/dialogs';
import { colors, font, spacing } from '../../theme';

type Filter = 'all' | 'unpaid' | 'partial' | 'paid' | 'void';

const STATUS_TONE: Record<string, Tone> = {
  unpaid: 'warning',
  partial: 'info',
  paid: 'success',
  void: 'neutral'
};

export function InvoicesScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { can } = useAuth();
  const studentId: number | undefined = route.params?.studentId;
  const [filter, setFilter] = useState<Filter>('all');

  const manage = can('invoices.manage');
  const invoices = useApi(
    () => api.finance.invoices({ student_id: studentId, status: filter === 'all' ? undefined : filter }),
    [studentId, filter]
  );
  const fees = useApi(() => api.fees.list(), []);
  const [busyFee, setBusyFee] = useState<number | null>(null);
  const summary = useApi(
    () => (manage ? api.finance.summary() : Promise.resolve(null)),
    [manage]
  );
  useRefreshOnFocus(invoices.reload);

  const list: Invoice[] = invoices.data?.invoices ?? [];

  function feeTargetLabel(fee: Fee) {
    if (fee.target_kind === 'grade') return `الصف ${fee.target_grade}`;
    if (fee.target_kind === 'bus') return 'الباص';
    return 'قائمة طلاب';
  }

  async function generateFee(id: number) {
    setBusyFee(id);
    try {
      const result = await api.fees.generate(id);
      fees.reload();
      notify('الرسوم', `اتعملت ${result.created} فاتورة، و${result.skipped} كانت موجودة قبل كده.`);
    } catch (err) {
      notify('مش اتعملت', messageOf(err));
    } finally {
      setBusyFee(null);
    }
  }

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={invoices.loading} onRefresh={invoices.reload} tintColor={colors.primary} />}
    >
      <AppBar
        title={studentId ? `المصروفات · ${route.params?.name ?? ''}`.trim() : 'المصروفات'}
        onBack={studentId ? () => navigation.goBack() : undefined}
        subtitle={manage ? 'اللي اتحسب واللي اتحصل واللي لسه' : 'مصروفات أسرتك'}
        right={manage ? <Button title="جديد" small onPress={() => navigation.navigate('InvoiceForm')} /> : undefined}
      />

      {can('invoices.read') && !studentId ? (
        <>
          <SectionHeader title="الرسوم" />
          <Card>
            {fees.loading && !fees.data ? <Loading /> : null}
            {(fees.data ?? []).length === 0 ? (
              <Text style={styles.emptyFees}>مفيش رسوم متسجلة للسنة دي لسه.</Text>
            ) : null}
            {(fees.data ?? []).map((fee, index) => (
              <ListRow
                key={fee.id}
                title={fee.title}
                subtitle={`${feeTargetLabel(fee)} · ${fee.invoice_count} فاتورة · ${fee.unpaid_count} لسه متدفعتش`}
                meta={money(fee.amount_cents / 100, fee.currency)}
                right={
                  can('fees.manage') || (can('bus.manage') && fee.target_kind === 'bus') ? (
                    <Button
                      title="اعمل الفواتير"
                      small
                      variant="secondary"
                      onPress={() => generateFee(fee.id)}
                      loading={busyFee === fee.id}
                    />
                  ) : undefined
                }
                last={index === (fees.data ?? []).length - 1}
              />
            ))}
            <View style={styles.feeActions}>
              {can('fees.manage') ? (
                <Button title="رسم جديد" variant="secondary" onPress={() => navigation.navigate('FeeForm')} />
              ) : null}
              {can('bus.manage') ? (
                <Button title="مشتركو الباص" variant="secondary" onPress={() => navigation.navigate('BusRoster')} />
              ) : null}
            </View>
          </Card>
        </>
      ) : null}

      {summary.data ? (
        <View style={styles.stats}>
          <StatTile label="لسه متحصل" value={money(summary.data.outstanding)} tone="accent" />
          <StatTile label="اتحصل" value={money(summary.data.collected)} tone="primary" />
        </View>
      ) : null}

      <Chips
        options={[
          { label: 'الكل', value: 'all' as Filter },
          { label: 'متأخرة', value: 'unpaid' as Filter },
          { label: 'مدفوعة جزئيًا', value: 'partial' as Filter },
          { label: 'مدفوعة', value: 'paid' as Filter }
        ]}
        value={filter}
        onChange={setFilter}
      />

      {invoices.error ? <ErrorNotice message={invoices.error} onRetry={invoices.reload} /> : null}
      {invoices.loading && !invoices.data ? <Loading /> : null}

      {!invoices.loading && list.length === 0 ? (
        <Card>
          <EmptyState title="مفيش فواتير هنا" message={manage ? 'اعمل واحدة بزر «جديد».' : 'لسه مفيش حاجة اتحسبت.'} />
        </Card>
      ) : null}

      {list.length > 0 ? (
        <Card>
          {list.map((invoice, index) => (
            <ListRow
              key={invoice.id}
              title={invoice.title}
              subtitle={`${invoice.student} · الاستحقاق ${shortDate(invoice.due_date)}`}
              meta={invoice.balance_cents > 0 ? `الباقي ${money(invoice.balance, invoice.currency)}` : 'خلص'}
              right={
                <View style={styles.right}>
                  <Text style={styles.amount}>{money(invoice.amount, invoice.currency)}</Text>
                  <Badge label={invoiceStatusLabel(invoice.status)} tone={STATUS_TONE[invoice.status] ?? 'neutral'} />
                </View>
              }
              onPress={() => navigation.navigate('InvoiceDetail', { invoiceId: invoice.id })}
              last={index === list.length - 1}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  emptyFees: { fontSize: font.small, color: colors.textMuted, lineHeight: 19 },
  feeActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { fontSize: 15, fontWeight: '700', color: colors.text }
});
