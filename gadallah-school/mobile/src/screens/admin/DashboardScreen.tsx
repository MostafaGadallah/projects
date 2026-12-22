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
  const { me } = useAuth();
  const stats = useApi(() => api.admin.stats(), []);
  const today = useApi(() => api.attendance.sessions({ date: todayISO() }), []);
  const audit = useApi(() => api.admin.audit({ limit: 5 }), []);
  useRefreshOnFocus(stats.reload);
  useRefreshOnFocus(today.reload);

  const firstName = me?.user.full_name.split(' ')[0] ?? 'there';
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
      <AppBar title={`Hello, ${firstName}`} subtitle={dateLabel(new Date().toISOString())} />

      {stats.error ? <ErrorNotice message={stats.error} onRetry={stats.reload} /> : null}
      {stats.loading && !stats.data ? <Loading /> : null}

      {stats.data ? (
        <>
          <View style={styles.row}>
            <StatTile label="Students" value={String(stats.data.students)} />
            <StatTile label="Teachers" value={String(stats.data.teachers)} />
          </View>
          <View style={styles.row}>
            <StatTile label="Classes" value={String(stats.data.classes)} />
            <StatTile label="Outstanding fees" value={money(stats.data.outstanding_fees)} tone="accent" />
          </View>
        </>
      ) : null}

      <SectionHeader title="Quick actions" />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="Open session" variant="secondary" onPress={() => navigation.navigate('SessionForm')} />
        </View>
        <View style={styles.action}>
          <Button title="Add account" variant="secondary" onPress={() => navigation.navigate('UserForm')} />
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="New invoice" variant="secondary" onPress={() => navigation.navigate('InvoiceForm')} />
        </View>
        <View style={styles.action}>
          <Button title="Add material" variant="secondary" onPress={() => navigation.navigate('ContentForm', {})} />
        </View>
      </View>

      <SectionHeader title="Today's attendance" />
      <Card>
        {today.loading && !today.data ? <Loading /> : null}
        {!today.loading && sessions.length === 0 ? (
          <Text style={styles.muted}>No sessions opened for today.</Text>
        ) : null}
        {sessions.map((session, index) => {
          const state = sessionState(session);
          return (
            <ListRow
              key={session.id}
              title={session.teacher}
              subtitle={`${timeLabel(session.opens_at)} to ${timeLabel(session.closes_at)}`}
              right={<Badge label={state.label} tone={state.tone} />}
              onPress={() => navigation.navigate('SessionDetail', { sessionId: session.id })}
              last={index === sessions.length - 1}
            />
          );
        })}
      </Card>

      <SectionHeader title="Latest changes" />
      <Card>
        {(audit.data?.logs ?? []).length === 0 ? <Text style={styles.muted}>Nothing recorded yet.</Text> : null}
        {(audit.data?.logs ?? []).map((entry, index, all) => (
          <ListRow
            key={entry.id}
            title={entry.action.replace(/\./g, ' ')}
            subtitle={entry.actor ?? 'System'}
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
