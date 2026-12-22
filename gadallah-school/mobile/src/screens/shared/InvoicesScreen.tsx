import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import type { Invoice } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge, type Tone } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { StatTile } from '../../components/StatTile';
import { money, shortDate } from '../../lib/format';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, spacing } from '../../theme';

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
  const summary = useApi(
    () => (manage ? api.finance.summary() : Promise.resolve(null)),
    [manage]
  );
  useRefreshOnFocus(invoices.reload);

  const list: Invoice[] = invoices.data?.invoices ?? [];

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={invoices.loading} onRefresh={invoices.reload} tintColor={colors.primary} />}
    >
      <AppBar
        title={studentId ? `Fees · ${route.params?.name ?? ''}`.trim() : 'Fees'}
        subtitle={manage ? 'Billed, collected and still owed' : 'Your family invoices'}
        right={manage ? <Button title="New" small onPress={() => navigation.navigate('InvoiceForm')} /> : undefined}
      />

      {summary.data ? (
        <View style={styles.stats}>
          <StatTile label="Outstanding" value={money(summary.data.outstanding)} tone="accent" />
          <StatTile label="Collected" value={money(summary.data.collected)} tone="primary" />
        </View>
      ) : null}

      <Chips
        options={[
          { label: 'All', value: 'all' as Filter },
          { label: 'Unpaid', value: 'unpaid' as Filter },
          { label: 'Part paid', value: 'partial' as Filter },
          { label: 'Paid', value: 'paid' as Filter }
        ]}
        value={filter}
        onChange={setFilter}
      />

      {invoices.error ? <ErrorNotice message={invoices.error} onRetry={invoices.reload} /> : null}
      {invoices.loading && !invoices.data ? <Loading /> : null}

      {!invoices.loading && list.length === 0 ? (
        <Card>
          <EmptyState title="No invoices here" message={manage ? 'Create one with the New button.' : 'Nothing has been billed yet.'} />
        </Card>
      ) : null}

      {list.length > 0 ? (
        <Card>
          {list.map((invoice, index) => (
            <ListRow
              key={invoice.id}
              title={invoice.title}
              subtitle={`${invoice.student} · due ${shortDate(invoice.due_date)}`}
              meta={invoice.balance_cents > 0 ? `Balance ${money(invoice.balance, invoice.currency)}` : 'Settled'}
              right={
                <View style={styles.right}>
                  <Text style={styles.amount}>{money(invoice.amount, invoice.currency)}</Text>
                  <Badge label={invoice.status} tone={STATUS_TONE[invoice.status] ?? 'neutral'} />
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
  stats: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { fontSize: 15, fontWeight: '700', color: colors.text }
});
