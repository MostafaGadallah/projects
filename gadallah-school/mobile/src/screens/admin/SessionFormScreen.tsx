import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice } from '../../components/States';
import { Select } from '../../components/Select';
import { toISOString, todayISO } from '../../lib/format';
import { currentPosition, LocationProblem, metres } from '../../lib/location';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function SessionFormScreen() {
  const navigation = useNavigation<any>();
  const teachers = useApi(() => api.teachers.list(), []);
  const recent = useApi(() => api.attendance.sessions({}), []);

  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [date, setDate] = useState(todayISO());
  const [opensAt, setOpensAt] = useState('07:30');
  const [closesAt, setClosesAt] = useState('14:00');
  const [label, setLabel] = useState('School day');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radius, setRadius] = useState('200');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();

  const lastSession = recent.data?.[0];

  useEffect(() => {
    if (lastSession && !latitude && !longitude) {
      setLatitude(String(lastSession.latitude));
      setLongitude(String(lastSession.longitude));
      setRadius(String(lastSession.radius_meters));
      setNotice(`Copied the place from the last session (${lastSession.teacher}).`);
    }
  }, [lastSession, latitude, longitude]);

  async function useMyPosition() {
    setLocating(true);
    setError(undefined);
    try {
      const position = await currentPosition();
      setLatitude(position.latitude.toFixed(6));
      setLongitude(position.longitude.toFixed(6));
      setNotice(
        `Using your position${
          position.accuracy ? `, accurate to about ${metres(position.accuracy)}` : ''
        }. Stand at the school gate when you do this.`
      );
    } catch (err) {
      setError(err instanceof LocationProblem ? err.message : messageOf(err));
    } finally {
      setLocating(false);
    }
  }

  async function create() {
    setError(undefined);
    if (!teacherId) {
      setError('Choose the teacher this session is for.');
      return;
    }
    const opens = toISOString(date, opensAt);
    const closes = toISOString(date, closesAt);
    if (!opens || !closes) {
      setError('Use a date like 2026-12-05 and times like 07:30.');
      return;
    }
    if (new Date(closes) <= new Date(opens)) {
      setError('The closing time must be after the opening time.');
      return;
    }
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
      setError('Set the school coordinates, either from your position or from the last session.');
      return;
    }
    setBusy(true);
    try {
      await api.attendance.createSession({
        teacher_id: teacherId,
        session_date: date,
        opens_at: opens,
        closes_at: closes,
        label: label.trim() || undefined,
        latitude: lat,
        longitude: lng,
        radius_meters: Number(radius) || 150
      });
      navigation.goBack();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title="Open a session" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <Select
          label="Teacher"
          placeholder="Who is this session for?"
          options={(teachers.data ?? []).map((teacher) => ({
            label: teacher.full_name,
            value: teacher.teacher_id,
            hint: teacher.specialization ?? undefined
          }))}
          value={teacherId}
          onChange={setTeacherId}
        />
        <Field label="Date" value={date} onChangeText={setDate} placeholder="2026-12-05" />
        <View style={styles.times}>
          <View style={styles.time}>
            <Field label="Opens" value={opensAt} onChangeText={setOpensAt} placeholder="07:30" />
          </View>
          <View style={styles.time}>
            <Field label="Closes" value={closesAt} onChangeText={setClosesAt} placeholder="14:00" />
          </View>
        </View>
        <Field label="Label" value={label} onChangeText={setLabel} placeholder="School day" />
      </Card>

      <Card>
        <Field
          label="Latitude"
          value={latitude}
          onChangeText={setLatitude}
          keyboardType="numbers-and-punctuation"
          placeholder="30.013100"
        />
        <Field
          label="Longitude"
          value={longitude}
          onChangeText={setLongitude}
          keyboardType="numbers-and-punctuation"
          placeholder="31.208900"
        />
        <Field
          label="Radius in metres"
          value={radius}
          onChangeText={setRadius}
          keyboardType="number-pad"
          helper="Between 50 and 5000. 150 to 250 m fits a school gate."
        />
        <Button title="Use my current position" variant="secondary" loading={locating} onPress={useMyPosition} />
      </Card>

      {notice ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      <Button title="Open the session" onPress={create} loading={busy} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', gap: spacing.md },
  time: { flex: 1 },
  notice: { backgroundColor: colors.primarySoft, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md },
  noticeText: { color: colors.primaryDark, fontSize: font.small, lineHeight: 18 }
});
