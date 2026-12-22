import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Constants from 'expo-constants';

import { api } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { ErrorNotice } from '../../components/States';
import { confirmAction, notify } from '../../lib/dialogs';
import { permissionLabel, scopeLabel } from '../../lib/labels';
import { messageOf } from '../../lib/useApi';
import { colors, font, radius, spacing } from '../../theme';

export function MoreScreen() {
  const { me, signOut, refresh, can } = useAuth();
  const navigation = useNavigation<any>();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const user = me?.user;

  async function changePassword() {
    setError(undefined);
    if (next.length < 8) return setError('كلمة المرور الجديدة لازم تكون 8 حروف على الأقل.');
    if (next !== again) return setError('كلمتين المرور الجداد مش زي بعض.');
    setBusy(true);
    try {
      await api.auth.changePassword(current, next);
      setCurrent('');
      setNext('');
      setAgain('');
      notify('كلمة المرور اتغيرت', 'استخدم كلمة المرور الجديدة المرة الجاية اللي تدخل فيها.');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    const ok = await confirmAction('تخرج من الحساب؟', 'هتحتاج إيميلك وكلمة المرور ترجع تاني.', 'خروج');
    if (ok) await signOut();
  }

  return (
    <Screen>
      <AppBar title="المزيد" subtitle="حسابك" />
      {error ? <ErrorNotice message={error} /> : null}

      {user ? (
        <Card>
          <View style={styles.head}>
            <Avatar name={user.full_name} size={48} />
            <View style={styles.headBody}>
              <Text style={styles.name}>{user.full_name}</Text>
              <Text style={styles.email}>{user.email}</Text>
            </View>
            <Badge label={user.role_name} tone="primary" />
          </View>
          <KeyValue label="بيشوف" value={scopeLabel(me?.access.scope)} />
          <KeyValue label="الموبايل" value={user.phone ?? '-'} />
        </Card>
      ) : null}

      {me?.access.permissions?.length ? (
        <Card>
          <SectionHeader title="اللي تقدر تعمله" />
          <View style={styles.perms}>
            {me.access.permissions.map((permission) => (
              <Text key={permission} style={styles.perm}>
                {permissionLabel(permission)}
              </Text>
            ))}
          </View>
        </Card>
      ) : null}

      {can('users.manage') ? (
        <Card>
          <SectionHeader title="إعداد المدرسة" />
          <ListRow
            title="الأدوار والصلاحيات"
            subtitle="مين يشوف إيه ويعدل إيه"
            onPress={() => navigation.navigate('Roles')}
          />
          <ListRow
            title="الطلاب"
            subtitle="كل الطلاب المسجلين"
            onPress={() => navigation.navigate('Students')}
          />
          <ListRow
            title="ضيف حساب"
            subtitle="طالب، ولي أمر، مدرس أو مشرف"
            onPress={() => navigation.navigate('UserForm')}
            last={!can('settings.manage')}
          />
          {can('settings.manage') ? (
            <ListRow
              title="مكان المبنى"
              subtitle="المكان اللي الحضور بيتقاس عليه"
              onPress={() => navigation.navigate('Building')}
              last
            />
          ) : null}
        </Card>
      ) : null}

      {can('attendance.manage') ? (
        <Card>
          <SectionHeader title="الحضور" />
          <ListRow
            title="افتح جلسة"
            subtitle="وقت لمدرس واحد، والمكان هو المبنى"
            onPress={() => navigation.navigate('SessionForm')}
            last
          />
        </Card>
      ) : null}

      <Card>
        <SectionHeader title="تغيير كلمة المرور" />
        <Field label="كلمة المرور الحالية" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Field label="كلمة المرور الجديدة" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" />
        <Field label="كلمة المرور الجديدة تاني" value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" />
        <Button title="غير كلمة المرور" variant="secondary" onPress={changePassword} loading={busy} />
      </Card>

      <Button title="حدّث بياناتي" variant="ghost" onPress={refresh} />
      <Button title="خروج" variant="danger" onPress={leave} fullWidth />

      <Text style={styles.footer}>تطبيق مدارس جادالله {Constants.expoConfig?.version ?? '1.0.0'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  headBody: { flex: 1, paddingHorizontal: spacing.md },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  email: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  perms: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  perm: {
    fontSize: font.tiny,
    color: colors.textMuted,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    overflow: 'hidden'
  },
  footer: { fontSize: font.tiny, color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg, lineHeight: 16 }
});
