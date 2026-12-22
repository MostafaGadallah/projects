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
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { dateLabel, timeLabel, todayISO } from '../../lib/format';
import { sessionState } from '../../lib/sessions';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function TeacherHomeScreen() {
  const { me } = useAuth();
  const navigation = useNavigation<any>();
  const sessions = useApi(() => api.attendance.sessions({ date: todayISO() }), []);
  const classes = useApi(() => api.me.classes(), []);
  useRefreshOnFocus(sessions.reload);
  useRefreshOnFocus(classes.reload);

  const firstName = me?.user.full_name.split(' ')[0] ?? '';
  const today = sessions.data ?? [];
  const open = today.find((session) => !session.check_in_at);
  const nextState = open ? sessionState(open) : null;
  const done = today.filter((session) => session.check_in_at).length;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={sessions.loading || classes.loading}
          onRefresh={() => {
            sessions.reload();
            classes.reload();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <AppBar title={`Hello, ${firstName}`} subtitle={dateLabel(new Date().toISOString())} />

      {sessions.error ? <ErrorNotice message={sessions.error} onRetry={sessions.reload} /> : null}
      {classes.error ? <ErrorNotice message={classes.error} onRetry={classes.reload} /> : null}

      <Card>
        <View style={styles.headRow}>
          <View>
            <Text style={styles.label}>النهاردة</Text>
            <Text style={styles.big}>{today.length === 0 ? 'مفيش جلسات' : `${done} من ${today.length} متسجلين`}</Text>
          </View>
          <Badge
            label={nextState ? nextState.label : today.length ? 'كله متسجل' : 'فاضي'}
            tone={nextState ? nextState.tone : 'success'}
          />
        </View>
      </Card>

      {open ? (
        <Card onPress={() => navigation.navigate('SessionDetail', { sessionId: open.id })}>
          <Text style={styles.label}>{nextState?.open ? 'تسجيل الحضور مفتوح' : 'الجلسة الجاية'}</Text>
          <Text style={styles.sessionTitle}>{open.label ?? 'جلسة حضور'}</Text>
          <Text style={styles.meta}>
            من {timeLabel(open.opens_at)} لـ {timeLabel(open.closes_at)} · من جوه المدرسة
          </Text>
          <View style={styles.cardAction}>
            <Button
              title={nextState?.open ? 'افتح تسجيل الحضور' : 'شوف الجلسة'}
              onPress={() => navigation.navigate('SessionDetail', { sessionId: open.id })}
            />
          </View>
        </Card>
      ) : null}

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="الحضور" variant="secondary" onPress={() => navigation.navigate('Attendance')} />
        </View>
        <View style={styles.action}>
          <Button title="المواد" variant="secondary" onPress={() => navigation.navigate('Materials')} />
        </View>
      </View>

      <SectionHeader title="فصولي" />
      <Card>
        {classes.loading && !classes.data ? <Loading /> : null}
        {(classes.data?.classes ?? []).length === 0 ? (
          <EmptyState title="مفيش فصول لسه" message="الإدارة هي اللي بتسند لك الفصول." />
        ) : null}
        {(classes.data?.classes ?? []).map((klass, index, all) => (
          <ListRow
            key={klass.id}
            title={klass.name}
            subtitle="المواد والطلاب والملفات"
            onPress={() => navigation.navigate('ClassDetail', { classId: klass.id, title: klass.name })}
            last={index === all.length - 1}
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: font.small, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '700' },
  big: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  sessionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  meta: { fontSize: font.small, color: colors.textMuted, marginTop: spacing.xs },
  cardAction: { marginTop: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  action: { flex: 1 }
});
