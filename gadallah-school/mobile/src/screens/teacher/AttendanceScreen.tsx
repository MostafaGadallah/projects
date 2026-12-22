import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { dateLabel, timeLabel } from '../../lib/format';
import { sessionState } from '../../lib/sessions';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

type Filter = 'all' | 'today' | 'past';

export function AttendanceScreen() {
  const navigation = useNavigation<any>();
  const [filter, setFilter] = useState<Filter>('all');
  const sessions = useApi(() => api.attendance.mine(), []);
  useRefreshOnFocus(sessions.reload);

  const now = new Date();
  const all = sessions.data ?? [];
  const filtered = all.filter((session) => {
    if (filter === 'today') return new Date(session.opens_at).toDateString() === now.toDateString();
    if (filter === 'past') return new Date(session.closes_at) < now;
    return true;
  });

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={sessions.loading} onRefresh={sessions.reload} tintColor={colors.primary} />}
    >
      <AppBar title="Attendance" subtitle="Check in and out from the school" />
      <Chips
        options={[
          { label: 'All', value: 'all' as Filter },
          { label: 'Today', value: 'today' as Filter },
          { label: 'Past', value: 'past' as Filter }
        ]}
        value={filter}
        onChange={setFilter}
      />

      {sessions.error ? <ErrorNotice message={sessions.error} onRetry={sessions.reload} /> : null}
      {sessions.loading && !sessions.data ? <Loading /> : null}

      {!sessions.loading && filtered.length === 0 ? (
        <Card>
          <EmptyState title="Nothing here" message="Sessions the office opens for you appear in this list." />
        </Card>
      ) : null}

      {filtered.length > 0 ? (
        <Card>
          {filtered.map((session, index) => {
            const state = sessionState(session, now);
            return (
              <ListRow
                key={session.id}
                title={session.label ?? 'Attendance session'}
                subtitle={`${dateLabel(session.opens_at)} · ${timeLabel(session.opens_at)} to ${timeLabel(session.closes_at)}`}
                meta={
                  session.check_in_at
                    ? `In ${timeLabel(session.check_in_at)}${session.check_out_at ? ` · Out ${timeLabel(session.check_out_at)}` : ''}`
                    : undefined
                }
                right={<Badge label={state.label} tone={state.tone} />}
                onPress={() => navigation.navigate('SessionDetail', { sessionId: session.id })}
                last={index === filtered.length - 1}
              />
            );
          })}
        </Card>
      ) : null}

      <Text style={styles.note}>
        Check-in only works inside the school area the office set for the session. The server measures the distance,
        not the phone.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, marginTop: spacing.md }
});
