import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { notify } from '../../lib/dialogs';
import { currentPosition, LocationProblem, metres } from '../../lib/location';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

// The school is one building and it does not move, so this screen is filled in
// once. Every teacher check-in is measured against the point saved here.
export function BuildingScreen() {
  const navigation = useNavigation<any>();
  const building = useApi(() => api.settings.building(), []);

  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radius, setRadius] = useState('200');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();

  useEffect(() => {
    if (!building.data) return;
    setName(building.data.name ?? '');
    setLatitude(String(building.data.latitude));
    setLongitude(String(building.data.longitude));
    setRadius(String(building.data.radius_meters));
  }, [building.data]);

  async function useMyPosition() {
    setLocating(true);
    setError(undefined);
    try {
      const position = await currentPosition();
      setLatitude(position.latitude.toFixed(6));
      setLongitude(position.longitude.toFixed(6));
      setNotice(
        `خدنا موقعك${position.accuracy ? `، دقيق لحوالي ${metres(position.accuracy)}` : ''}. خليك واقف على باب المدرسة وانت بتعمل ده.`
      );
    } catch (err) {
      setError(err instanceof LocationProblem ? err.message : messageOf(err));
    } finally {
      setLocating(false);
    }
  }

  async function save() {
    setError(undefined);
    const lat = Number(latitude);
    const lng = Number(longitude);
    const metresValue = Number(radius);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
      setError('حدد مكان المبنى: يا من موقعك الحالي، يا تكتب الإحداثيات.');
      return;
    }
    if (!Number.isFinite(metresValue) || metresValue < 50 || metresValue > 5000) {
      setError('النطاق لازم يكون بين 50 و 5000 متر.');
      return;
    }
    setBusy(true);
    try {
      await api.settings.saveBuilding({
        name: name.trim() || undefined,
        latitude: lat,
        longitude: lng,
        radius_meters: metresValue
      });
      building.reload();
      notify('مكان المبنى اتظبط', 'كل تسجيل حضور من هنا ورايح بيتقاس على المكان ده.');
      navigation.goBack();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title="مكان المبنى" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}
      {building.loading && !building.data ? <Loading /> : null}

      <Card>
        <Text style={styles.lead}>
          المدرسة مبنى واحد ومش بيتغير، فالمكان بيتسجل هنا مرة واحدة. المدرس بيتسجل حضوره لما يكون جوه النطاق ده.
        </Text>
        {building.data ? (
          <Text style={styles.saved}>
            متسجل حاليًا: {building.data.name ?? 'من غير اسم'} — نطاق {metres(building.data.radius_meters)}
          </Text>
        ) : (
          <Text style={styles.missing}>لسه متسجلش. المدرسين مش هيقدروا يسجلوا حضورهم قبل ما تسجله.</Text>
        )}
      </Card>

      <Card>
        <SectionHeader title="المكان" />
        <Field label="اسم المكان" value={name} onChangeText={setName} placeholder="مبنى المدرسة" />
        <Field
          label="خط العرض"
          value={latitude}
          onChangeText={setLatitude}
          keyboardType="numbers-and-punctuation"
          placeholder="30.013100"
        />
        <Field
          label="خط الطول"
          value={longitude}
          onChangeText={setLongitude}
          keyboardType="numbers-and-punctuation"
          placeholder="31.208900"
        />
        <Field
          label="النطاق بالمتر"
          value={radius}
          onChangeText={setRadius}
          keyboardType="number-pad"
          helper="من 50 لـ 5000. من 150 لـ 250 متر بيغطي بوابة المدرسة."
        />
        <Button title="استخدم موقعي الحالي" variant="secondary" loading={locating} onPress={useMyPosition} />
      </Card>

      {notice ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      <Button title="احفظ المكان" onPress={save} loading={busy} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, marginBottom: spacing.sm },
  saved: { fontSize: font.small, color: colors.primaryDark, fontWeight: '600' },
  missing: { fontSize: font.small, color: colors.warning, fontWeight: '600' },
  notice: { backgroundColor: colors.primarySoft, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md },
  noticeText: { color: colors.primaryDark, fontSize: font.small, lineHeight: 18 }
});
