import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { dateLabel, timeLabel, timeRange } from '../../lib/format';
import { currentPosition, distanceMeters, LocationProblem, metres, type Position } from '../../lib/location';
import { sessionState } from '../../lib/sessions';
import { messageOf, useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function SessionDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const sessionId: number = route.params.sessionId;

  const { me, can } = useAuth();
  const session = useApi(() => api.attendance.session(sessionId), [sessionId]);
  useRefreshOnFocus(session.reload);
  const building = useApi(() => api.settings.building(), []);
  // Only the teacher the session belongs to records attendance on it; a
  // supervisor opens the same screen to look, not to check in.
  const ownsSession = me?.access.scope === 'classes';
  const [position, setPosition] = useState<Position | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();

  const data = session.data;
  const now = new Date();
  const state = data ? sessionState(data, now) : null;
  const withinWindow = data ? now >= new Date(data.opens_at) && now <= new Date(data.closes_at) : false;

  async function locate(): Promise<Position | null> {
    setLocating(true);
    setError(undefined);
    try {
      const found = await currentPosition();
      setPosition(found);
      if (building.data) setDistance(distanceMeters(found, building.data));
      return found;
    } catch (err) {
      setError(err instanceof LocationProblem ? err.message : messageOf(err));
      return null;
    } finally {
      setLocating(false);
    }
  }

  async function record(kind: 'in' | 'out') {
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    const found = position ?? (await locate());
    if (!found) {
      setBusy(false);
      return;
    }
    try {
      if (kind === 'in') {
        await api.attendance.checkIn(sessionId, found.latitude, found.longitude);
        setNotice('اتسجل حضورك. الوقت والمسافة محفوظين على السيرفر.');
      } else {
        await api.attendance.checkOut(sessionId, found.latitude, found.longitude);
        setNotice('اتسجل انصرافك. يوم سعيد.');
      }
      session.reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422 && err.details?.distance_meters !== undefined) {
        setError(
          `You are ${metres(Number(err.details.distance_meters))} from the school; check-in works within ${metres(
            Number(err.details.radius_meters ?? 0)
          )}.`
        );
      } else {
        setError(messageOf(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={session.loading} onRefresh={session.reload} tintColor={colors.primary} />}
    >
      <AppBar title={data?.label ?? 'حصة حضور'} onBack={() => navigation.goBack()} />
      {session.error ? <ErrorNotice message={session.error} onRetry={session.reload} /> : null}
      {session.loading && !data ? <Loading /> : null}

      {data && state ? (
        <>
          <Card>
            <View style={styles.head}>
              <Text style={styles.date}>{dateLabel(data.opens_at)}</Text>
              <Badge label={state.label} tone={state.tone} />
            </View>
            <KeyValue label="الوقت" value={timeRange(data.opens_at, data.closes_at)} />
            <KeyValue
              label="النطاق المسموح"
              value={building.data ? `${metres(building.data.radius_meters)} حول المدرسة` : 'لسه متحددش'}
            />
            {data.check_in_at ? (
              <KeyValue
                label="سجل الحضور"
                value={`${timeLabel(data.check_in_at)}${
                  data.check_in_distance_m !== null ? ` · ${metres(data.check_in_distance_m)}` : ''
                }`}
              />
            ) : null}
            {data.check_out_at ? (
              <KeyValue
                label="سجل الانصراف"
                value={`${timeLabel(data.check_out_at)}${
                  data.check_out_distance_m !== null ? ` · ${metres(data.check_out_distance_m)}` : ''
                }`}
              />
            ) : null}
          </Card>

          {error ? <ErrorNotice message={error} /> : null}
          {notice ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          <SectionHeader title="موقعك" />
          <Card>
            <Text style={styles.muted}>
              {distance === null
                ? 'التطبيق بيقرا موقعك لما تطلب انت بس، وبيبعت مع تسجيل الحضور.'
                : `انت على بعد حوالي ${metres(distance)} من المدرسة.`}
            </Text>
            <View style={styles.cardAction}>
              <Button title="شوف موقعي" variant="secondary" loading={locating} onPress={locate} />
            </View>
          </Card>

          {!ownsSession ? null : !data.check_in_at ? (
            <Button
              title={withinWindow ? 'سجل حضورك' : 'تسجيل الحضور مش مفتوح'}
              disabled={!withinWindow}
              loading={busy}
              onPress={() => record('in')}
              fullWidth
            />
          ) : !data.check_out_at ? (
            <Button
              title={withinWindow ? 'سجل انصرافك' : 'تسجيل الانصراف مش مفتوح'}
              disabled={!withinWindow}
              loading={busy}
              onPress={() => record('out')}
              fullWidth
            />
          ) : (
            <Card>
              <Text style={styles.muted}>الحصة دي خلصت.</Text>
            </Card>
          )}

          {!withinWindow ? (
            <Text style={styles.hint}>
              بره الوقت ده السيرفر بيرفض تسجيل الحضور والانصراف، حتى لو انت في المكان الصح.
            </Text>
          ) : null}

          {can('attendance.students.read') ? (
            <Button
              title={`حضور الطلاب · ${data.students_recorded ?? 0} من ${data.class_size ?? 0}`}
              variant="secondary"
              onPress={() =>
                navigation.navigate('StudentAttendance', {
                  sessionId,
                  className: data.class_name ?? undefined
                })
              }
              fullWidth
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  date: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  muted: { fontSize: font.small, color: colors.textMuted, lineHeight: 19 },
  cardAction: { marginTop: spacing.md },
  notice: { backgroundColor: colors.successSoft, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md },
  noticeText: { color: colors.success, fontSize: font.small, fontWeight: '600' },
  hint: { fontSize: font.small, color: colors.textMuted, marginTop: spacing.md, lineHeight: 19 }
});
