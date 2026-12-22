import React from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { StatTile } from '../../components/StatTile';
import { dateLabel, money, timeLabel, todayISO } from '../../lib/format';
import { sessionState } from '../../lib/sessions';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function DashboardScreen() {
  const navigation = useNavigation<any>();
  const { me, can } = useAuth();
  const stats = useApi(() => api.admin.stats(), []);
  const today = useApi(() => api.attendance.sessions({ date: todayISO() }), []);
  const audit = useApi(() => api.admin.audit({ limit: 5 }), []);
  useRefreshOnFocus(stats.reload);
  useRefreshOnFocus(today.reload);

  const firstName = me?.user.full_name.split(' ')[0] ?? '';
  const sessions = today.data ?? [];

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={stats.loading}
          onRefresh={() => {
            stats.reload();
            today.reload();
            audit.reload();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <AppBar title={`أهلاً ${firstName}`} subtitle={dateLabel(new Date().toISOString())} />

      {stats.error ? <ErrorNotice message={stats.error} onRetry={stats.reload} /> : null}
      {stats.loading && !stats.data ? <Loading /> : null}

      {stats.data ? (
        <>
          <View style={styles.row}>
            <StatTile label="الطلاب" value={String(stats.data.students)} />
            <StatTile label="المدرسين" value={String(stats.data.teachers)} />
          </View>
          <View style={styles.row}>
            <StatTile label="الفصول" value={String(stats.data.classes)} />
            <StatTile label="مصروفات لسه" value={money(stats.data.outstanding_fees)} tone="accent" />
          </View>
        </>
      ) : null}

      {can('attendance.manage') || can('users.manage') || can('invoices.manage') || can('content.manage') ? (
        <>
          <SectionHeader title="إجراءات سريعة" />
          {can('attendance.manage') || can('users.manage') ? (
            <View style={styles.actions}>
              {can('attendance.manage') ? (
                <View style={styles.action}>
                  <Button title="افتح جلسة" variant="secondary" onPress={() => navigation.navigate('SessionForm')} />
                </View>
              ) : null}
              {can('users.manage') ? (
                <View style={styles.action}>
                  <Button title="ضيف حساب" variant="secondary" onPress={() => navigation.navigate('UserForm')} />
                </View>
              ) : null}
            </View>
          ) : null}
          {can('invoices.manage') || can('content.manage') ? (
            <View style={styles.actions}>
              {can('invoices.manage') ? (
                <View style={styles.action}>
                  <Button title="فاتورة جديدة" variant="secondary" onPress={() => navigation.navigate('InvoiceForm')} />
                </View>
              ) : null}
              {can('content.manage') ? (
                <View style={styles.action}>
                  <Button title="ضيف مادة" variant="secondary" onPress={() => navigation.navigate('ContentForm', {})} />
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}

      <SectionHeader title="حضور النهاردة" />
      <Card>
        {today.loading && !today.data ? <Loading /> : null}
        {!today.loading && sessions.length === 0 ? (
          <Text style={styles.muted}>مفيش جلسات مفتوحة النهاردة.</Text>
        ) : null}
        {sessions.map((session, index) => {
          const state = sessionState(session);
          return (
            <ListRow
              key={session.id}
              title={session.teacher}
              subtitle={`${timeLabel(session.opens_at)} لـ ${timeLabel(session.closes_at)}`}
              right={<Badge label={state.label} tone={state.tone} />}
              onPress={() => navigation.navigate('SessionDetail', { sessionId: session.id })}
              last={index === sessions.length - 1}
            />
          );
        })}
      </Card>

      <SectionHeader title="آخر التغييرات" />
      <Card>
        {(audit.data?.logs ?? []).length === 0 ? <Text style={styles.muted}>لسه مفيش حاجة متسجلة.</Text> : null}
        {(audit.data?.logs ?? []).map((entry, index, all) => (
          <ListRow
            key={entry.id}
            title={entry.action.replace(/\./g, ' ')}
            subtitle={entry.actor ?? 'النظام'}
            meta={timeLabel(entry.created_at)}
            last={index === all.length - 1}
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  action: { flex: 1 },
  muted: { fontSize: font.small, color: colors.textMuted }
});
