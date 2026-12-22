import React from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { moneyFromCents, shortDate } from '../../lib/format';
import { contentTypeLabel } from '../../lib/labels';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function ParentHomeScreen() {
  const { me } = useAuth();
  const navigation = useNavigation<any>();
  const children = useApi(() => api.me.children(), []);
  const firstClassId = children.data?.[0]?.class_id ?? undefined;
  const materials = useApi(
    () => (firstClassId ? api.content.list({ class_id: firstClassId }) : Promise.resolve({ items: [], total: 0 })),
    [firstClassId]
  );

  // One small call per child so the card can say what is still owed without
  // opening the fees tab.
  const balances = useApi(async () => {
    const list = children.data ?? [];
    const rows = await Promise.all(
      list.map(async (child) => {
        const result = await api.finance.invoices({ student_id: child.student_id });
        const open = result.invoices.filter((invoice) => invoice.status !== 'void');
        const outstanding = open.reduce((sum, invoice) => sum + invoice.balance_cents, 0);
        return { student_id: child.student_id, outstanding, count: open.filter((invoice) => invoice.balance_cents > 0).length };
      })
    );
    return rows;
  }, [children.data]);

  useRefreshOnFocus(children.reload);
  useRefreshOnFocus(balances.reload);

  const firstName = me?.user.full_name.split(' ')[0] ?? '';
  const list = children.data ?? [];
  const latest = (materials.data?.items ?? []).slice(0, 3);

  function balanceOf(studentId: number) {
    return balances.data?.find((row) => row.student_id === studentId);
  }

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={children.loading || balances.loading}
          onRefresh={() => {
            children.reload();
            balances.reload();
            materials.reload();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <AppBar title={`أهلاً ${firstName}`} subtitle="أولادك ومدرستهم" />

      {children.error ? <ErrorNotice message={children.error} onRetry={children.reload} /> : null}
      {children.loading && !children.data ? <Loading /> : null}

      {!children.loading && list.length === 0 ? (
        <Card>
          <EmptyState title="لسه مفيش أولاد مرتبطين" message="إدارة المدرسة بتربط حسابك بأولادك." />
        </Card>
      ) : null}

      {list.map((child) => {
        const balance = balanceOf(child.student_id);
        const owed = balance?.outstanding ?? 0;
        return (
          <Card
            key={child.student_id}
            onPress={() => navigation.navigate('ChildDetail', { studentId: child.student_id, name: child.full_name })}
          >
            <View style={styles.row}>
              <Avatar name={child.full_name} size={44} />
              <View style={styles.rowBody}>
                <Text style={styles.name}>{child.full_name}</Text>
                <Text style={styles.meta}>
                  {child.class_name ?? 'لسه من غير فصل'} · {child.student_code}
                </Text>
              </View>
              <Badge label={child.relationship} tone="primary" />
            </View>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceLabel}>مصروفات المدرسة</Text>
              <Text style={[styles.balanceValue, owed > 0 && styles.owed]}>
                {balance ? (owed > 0 ? `${moneyFromCents(owed)} فاضل` : 'كله متدفع') : 'بيتحسب...'}
              </Text>
            </View>
          </Card>
        );
      })}

      {latest.length ? (
        <>
          <SectionHeader title="آخر المواد" />
          <Card>
            {latest.map((item, index) => (
              <ListRow
                key={item.id}
                title={item.title}
                subtitle={`${item.subject ?? item.class} · ${shortDate(item.created_at)}`}
                meta={contentTypeLabel(item.type)}
                onPress={() => navigation.navigate('ContentDetail', { contentId: item.id })}
                last={index === latest.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}

      <SectionHeader title="اختصارات" />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="المصروفات" variant="secondary" onPress={() => navigation.navigate('Fees')} />
        </View>
        <View style={styles.action}>
          <Button title="المواد" variant="secondary" onPress={() => navigation.navigate('Materials')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBody: { flex: 1, marginLeft: spacing.md },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  meta: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border
  },
  balanceLabel: { fontSize: font.small, color: colors.textMuted },
  balanceValue: { fontSize: font.body, fontWeight: '700', color: colors.text },
  owed: { color: colors.warning },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1 }
});
