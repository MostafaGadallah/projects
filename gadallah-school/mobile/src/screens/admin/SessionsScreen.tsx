import React, { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { useAuth } from '../../auth/AuthContext';
import { isoDayOffset, shortDate, timeLabel, todayISO } from '../../lib/format';
import { sessionState } from '../../lib/sessions';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function SessionsScreen() {
  const navigation = useNavigation<any>();
  const { can } = useAuth();
  const [date, setDate] = useState(todayISO());

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const value = isoDayOffset(-index);
        return { label: index === 0 ? 'النهاردة' : shortDate(value), value };
      }),
    []
  );

  const sessions = useApi(() => api.attendance.sessions({ date }), [date]);
  useRefreshOnFocus(sessions.reload);
  const list = sessions.data ?? [];

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={sessions.loading} onRefresh={sessions.reload} tintColor={colors.primary} />}
    >
      <AppBar
        title="الحضور"
        subtitle="جلسات المدرسين وتسجيل حضورهم"
        right={
          can('attendance.manage') ? (
            <Button title="افتح" small onPress={() => navigation.navigate('SessionForm')} />
          ) : undefined
        }
      />
      <Chips options={days} value={date} onChange={setDate} />

      {sessions.error ? <ErrorNotice message={sessions.error} onRetry={sessions.reload} /> : null}
      {sessions.loading && !sessions.data ? <Loading /> : null}

      {!sessions.loading && list.length === 0 ? (
        <Card>
          <EmptyState title="مفيش جلسات اليوم ده" message="افتح جلسة والمدرس يقدر يسجل حضوره من المدرسة." />
        </Card>
      ) : null}

      {list.length > 0 ? (
        <Card>
          {list.map((session, index) => {
            const state = sessionState(session);
            return (
              <ListRow
                key={session.id}
                title={session.teacher}
                subtitle={`${timeLabel(session.opens_at)} لـ ${timeLabel(session.closes_at)} · ${session.label ?? 'جلسة'}`}
                meta={
                  session.check_in_at
                    ? `In ${timeLabel(session.check_in_at)}${
                        session.check_out_at ? ` · انصرف ${timeLabel(session.check_out_at)}` : ' · لسه جوه'
                      }`
                    : 'لسه مسجلش حضور'
                }
                right={<Badge label={state.label} tone={state.tone} />}
                onPress={() => navigation.navigate('SessionDetail', { sessionId: session.id })}
                last={index === list.length - 1}
              />
            );
          })}
        </Card>
      ) : null}

      <Text style={styles.note}>
        A session is a window plus a place. The teacher can only check in and out inside the radius set here, and the
        server measures the distance.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, marginTop: spacing.md }
});
