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
import { isoDayOffset, shortDate, timeLabel, timeRange, todayISO } from '../../lib/format';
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
        subtitle="حصص المدرسين وتسجيل حضورهم"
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
          <EmptyState title="مفيش حصص اليوم ده" message="افتح حصة والمدرس يقدر يسجل حضوره من المدرسة." />
        </Card>
      ) : null}

      {list.length > 0 ? (
        <Card>
          {list.map((session, index) => {
            const state = sessionState(session);
            const teacherMeta = session.check_in_at
              ? `حضور ${timeLabel(session.check_in_at)}${
                  session.check_out_at ? ` · انصرف ${timeLabel(session.check_out_at)}` : ' · لسه جوه'
                }`
              : 'لسه ما اتسجلش حضور';
            // A supervisor needs to see, at a glance, which classes still have
            // nobody marked.
            const studentsMeta = session.class_size
              ? session.students_recorded > 0
                ? `طلاب ${session.students_recorded} من ${session.class_size}`
                : 'حضور الطلاب ما اتسجلش'
              : null;
            // One line per session: the class roster when the session has a
            // class, the teacher's own check-in when it does not.
            const rowMeta = studentsMeta ?? teacherMeta;
            return (
              <ListRow
                key={session.id}
                title={session.teacher}
                subtitle={`${timeRange(session.opens_at, session.closes_at)} · ${session.label ?? 'حصة'}${
                  session.class_name ? ` · ${session.class_name}` : ''
                }`}
                meta={rowMeta}
                right={<Badge label={state.label} tone={state.tone} />}
                onPress={() => navigation.navigate('SessionDetail', { sessionId: session.id })}
                last={index === list.length - 1}
              />
            );
          })}
        </Card>
      ) : null}

      <Text style={styles.note}>
        الحصة ليها وقت ومكان. المدرس بيسجل حضوره وانصرافه جوه نطاق المبنى بس، والسيرفر هو اللي بيقيس المسافة.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, marginTop: spacing.md }
});
