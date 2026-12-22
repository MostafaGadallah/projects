import React, { useState } from 'react';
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
import { metres } from '../../lib/location';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

// A session is only a window for one teacher. Where the school is lives in one
// place the admin sets once, so nothing here asks for coordinates.
export function SessionFormScreen() {
  const navigation = useNavigation<any>();
  const teachers = useApi(() => api.teachers.list(), []);
  const classes = useApi(() => api.classes.list(), []);
  const building = useApi(() => api.settings.building(), []);

  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [classId, setClassId] = useState<number | null>(null);
  const [date, setDate] = useState(todayISO());
  const [opensAt, setOpensAt] = useState('07:30');
  const [closesAt, setClosesAt] = useState('14:00');
  const [label, setLabel] = useState('يوم دراسي');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function create() {
    setError(undefined);
    if (!teacherId) {
      setError('اختار المدرس اللي الحصة ليه.');
      return;
    }
    const opens = toISOString(date, opensAt);
    const closes = toISOString(date, closesAt);
    if (!opens || !closes) {
      setError('التاريخ زي 2026-12-05 والوقت زي 07:30.');
      return;
    }
    if (new Date(closes) <= new Date(opens)) {
      setError('وقت القفل لازم يكون بعد وقت الفتح.');
      return;
    }
    setBusy(true);
    try {
      await api.attendance.createSession({
        teacher_id: teacherId,
        class_id: classId ?? undefined,
        session_date: date,
        opens_at: opens,
        closes_at: closes,
        label: label.trim() || undefined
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
      <AppBar title="افتح حصة" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <Select
          label="المدرس"
          placeholder="الحصة لمين؟"
          options={(teachers.data ?? []).map((teacher) => ({
            label: teacher.full_name,
            value: teacher.teacher_id,
            hint: teacher.specialization ?? undefined
          }))}
          value={teacherId}
          onChange={setTeacherId}
        />
        <Select
          label="الفصل"
          placeholder="حصة أنهي فصل؟"
          options={(classes.data ?? []).map((klass) => ({
            label: klass.name,
            value: klass.id,
            hint: klass.room ?? undefined
          }))}
          value={classId}
          onChange={setClassId}
          helper="الفصل هو اللي بيحدد طلاب الحصة اللي هيتسجل حضورهم."
        />
        <Field label="التاريخ" value={date} onChangeText={setDate} placeholder="2026-12-05" />
        <View style={styles.times}>
          <View style={styles.time}>
            <Field label="بتفتح" value={opensAt} onChangeText={setOpensAt} placeholder="07:30" />
          </View>
          <View style={styles.time}>
            <Field label="بتقفل" value={closesAt} onChangeText={setClosesAt} placeholder="14:00" />
          </View>
        </View>
        <Field label="الاسم" value={label} onChangeText={setLabel} placeholder="يوم دراسي" />
      </Card>

      <Card>
        <Text style={styles.buildingTitle}>الحضور بيتسجل من مكان المبنى</Text>
        {building.data ? (
          <Text style={styles.buildingBody}>
            {building.data.name ?? 'مبنى المدرسة'} — نطاق {metres(building.data.radius_meters)} حول المبنى.
          </Text>
        ) : (
          <Text style={styles.missing}>
            مكان المبنى لسه متسجلش، والمدرسين مش هيقدروا يسجلوا حضورهم. حدده من «مكان المبنى» في شاشة المزيد.
          </Text>
        )}
      </Card>

      <Button title="افتح الحصة" onPress={create} loading={busy} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', gap: spacing.md },
  time: { flex: 1 },
  buildingTitle: { fontSize: font.small, fontWeight: '700', color: colors.text, marginBottom: 4 },
  buildingBody: { fontSize: font.small, color: colors.textMuted, lineHeight: 18 },
  missing: { fontSize: font.small, color: colors.warning, lineHeight: 18 }
});
