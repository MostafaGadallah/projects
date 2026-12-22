import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { ApiError } from '../../api/client';
import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { dateLabel, timeLabel } from '../../lib/format';
import { currentPosition, distanceMeters, LocationProblem, metres, type Position } from '../../lib/location';
import { sessionState } from '../../lib/sessions';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function SessionDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const sessionId: number = route.params.sessionId;

  const session = useApi(() => api.attendance.session(sessionId), [sessionId]);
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
      if (data) setDistance(distanceMeters(found, { latitude: data.latitude, longitude: data.longitude }));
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
        setNotice('Checked in. The time and the distance are saved on the server.');
      } else {
        await api.attendance.checkOut(sessionId, found.latitude, found.longitude);
        setNotice('Checked out. Have a good day.');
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
      <AppBar title={data?.label ?? 'Attendance session'} onBack={() => navigation.goBack()} />
      {session.error ? <ErrorNotice message={session.error} onRetry={session.reload} /> : null}
      {session.loading && !data ? <Loading /> : null}

      {data && state ? (
        <>
          <Card>
            <View style={styles.head}>
              <Text style={styles.date}>{dateLabel(data.opens_at)}</Text>
              <Badge label={state.label} tone={state.tone} />
            </View>
            <KeyValue label="Window" value={`${timeLabel(data.opens_at)} to ${timeLabel(data.closes_at)}`} />
            <KeyValue label="Allowed area" value={`${data.radius_meters} m around the school`} />
            {data.check_in_at ? (
              <KeyValue
                label="Checked in"
                value={`${timeLabel(data.check_in_at)}${
                  data.check_in_distance_m !== null ? ` · ${metres(data.check_in_distance_m)}` : ''
                }`}
              />
            ) : null}
            {data.check_out_at ? (
              <KeyValue
                label="Checked out"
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

          <SectionHeader title="Your position" />
          <Card>
            <Text style={styles.muted}>
              {distance === null
                ? 'The app reads your position only when you ask it to, and sends it with the check-in.'
                : `You are about ${metres(distance)} from the school.`}
            </Text>
            <View style={styles.cardAction}>
              <Button title="Check my position" variant="secondary" loading={locating} onPress={locate} />
            </View>
          </Card>

          {!data.check_in_at ? (
            <Button
              title={withinWindow ? 'Check in' : 'Check-in is not open'}
              disabled={!withinWindow}
              loading={busy}
              onPress={() => record('in')}
              fullWidth
            />
          ) : !data.check_out_at ? (
            <Button
              title={withinWindow ? 'Check out' : 'Check-out is not open'}
              disabled={!withinWindow}
              loading={busy}
              onPress={() => record('out')}
              fullWidth
            />
          ) : (
            <Card>
              <Text style={styles.muted}>This session is complete.</Text>
            </Card>
          )}

          {!withinWindow ? (
            <Text style={styles.hint}>
              Outside the window the server refuses check-in and check-out, even from the right place.
            </Text>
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
