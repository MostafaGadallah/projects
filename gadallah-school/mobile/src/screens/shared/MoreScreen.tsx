import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Constants from 'expo-constants';

import { api } from '../../api/endpoints';
import { API_URL } from '../../api/config';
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
import { messageOf } from '../../lib/useApi';
import { colors, font, radius, spacing } from '../../theme';

const SCOPE_TEXT: Record<string, string> = {
  self: 'Only their own record',
  children: 'Their own children',
  classes: 'The classes they teach',
  all: 'The whole school'
};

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
    if (next.length < 8) return setError('The new password needs at least 8 characters.');
    if (next !== again) return setError('The two new passwords do not match.');
    setBusy(true);
    try {
      await api.auth.changePassword(current, next);
      setCurrent('');
      setNext('');
      setAgain('');
      notify('Password changed', 'Use the new password the next time you sign in.');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    const ok = await confirmAction('Sign out?', 'You will need your email and password to come back.', 'Sign out');
    if (ok) await signOut();
  }

  return (
    <Screen>
      <AppBar title="More" subtitle="Your account" />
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
          <KeyValue label="Sees" value={SCOPE_TEXT[me?.access.scope ?? 'self'] ?? me?.access.scope ?? '-'} />
          <KeyValue label="Phone" value={user.phone ?? '-'} />
        </Card>
      ) : null}

      {me?.access.permissions?.length ? (
        <Card>
          <SectionHeader title="What you can do" />
          <View style={styles.perms}>
            {me.access.permissions.map((permission) => (
              <Text key={permission} style={styles.perm}>
                {permission === '*' ? 'everything' : permission}
              </Text>
            ))}
          </View>
        </Card>
      ) : null}

      {can('users.manage') ? (
        <Card>
          <SectionHeader title="School setup" />
          <ListRow
            title="Roles and permissions"
            subtitle="Who can see and change what"
            onPress={() => navigation.navigate('Roles')}
          />
          <ListRow
            title="Students"
            subtitle="Every student on the roll"
            onPress={() => navigation.navigate('Students')}
          />
          <ListRow
            title="Add an account"
            subtitle="Student, parent or teacher"
            onPress={() => navigation.navigate('UserForm')}
            last
          />
        </Card>
      ) : null}

      {can('attendance.manage') ? (
        <Card>
          <SectionHeader title="Attendance" />
          <ListRow
            title="Open a session"
            subtitle="A window plus the school location"
            onPress={() => navigation.navigate('SessionForm')}
            last
          />
        </Card>
      ) : null}

      <Card>
        <SectionHeader title="Change password" />
        <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" />
        <Field label="New password again" value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" />
        <Button title="Change password" variant="secondary" onPress={changePassword} loading={busy} />
      </Card>

      <Button title="Refresh my details" variant="ghost" onPress={refresh} />
      <Button title="Sign out" variant="danger" onPress={leave} fullWidth />

      <Text style={styles.footer}>
        Gadallah School app {Constants.expoConfig?.version ?? '1.0.0'}
        {'\n'}
        {API_URL}
      </Text>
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
