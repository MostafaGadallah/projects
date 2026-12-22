import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { confirmAction, notify } from '../../lib/dialogs';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const PROFILE_LABELS: Record<string, string> = {
  student_code: 'Student code',
  date_of_birth: 'Date of birth',
  grade_level: 'Grade',
  class_name: 'Class',
  employee_code: 'Employee code',
  specialization: 'Subject taught',
  hired_on: 'Hired on',
  occupation: 'Occupation',
  relationship: 'Relationship'
};

export function UserDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const userId: number = route.params?.userId;

  const detail = useApi(() => api.users.get(userId), [userId]);
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const user = detail.data?.user;
  const profile = detail.data?.profile ?? {};

  async function toggleActive() {
    if (!user) return;
    const ok = await confirmAction(
      user.is_active ? 'Disable this account?' : 'Enable this account?',
      user.is_active
        ? `${user.full_name} will not be able to sign in until you enable the account again.`
        : `${user.full_name} will be able to sign in again.`,
      user.is_active ? 'Disable' : 'Enable'
    );
    if (!ok) return;
    setBusy(true);
    setError(undefined);
    try {
      if (user.is_active) await api.users.deactivate(user.id);
      else await api.users.activate(user.id);
      detail.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!user) return;
    const password = newPassword.trim();
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    const ok = await confirmAction(
      'Set a new password?',
      `You will need to tell ${user.full_name} the new password yourself. Nothing is emailed.`,
      'Set password'
    );
    if (!ok) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.users.resetPassword(user.id, password);
      setNewPassword('');
      notify('Password changed', 'Give it to them in person or on the phone.');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title={user?.full_name ?? route.params?.name ?? 'Account'} onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}
      {detail.loading && !detail.data ? <Loading /> : null}
      {detail.error ? <ErrorNotice message={detail.error} onRetry={detail.reload} /> : null}

      {user ? (
        <>
          <Card>
            <View style={styles.head}>
              <Text style={styles.name}>{user.full_name}</Text>
              <Badge label={user.role_name} tone="primary" />
            </View>
            <KeyValue label="Email" value={user.email} />
            <KeyValue label="Phone" value={user.phone ?? '-'} />
            <KeyValue label="Status" value={user.is_active ? 'Active' : 'Disabled'} />
            <KeyValue label="Added" value={new Date(user.created_at).toLocaleDateString()} />
          </Card>

          {Object.keys(profile).length ? (
            <Card>
              <SectionHeader title="Profile" />
              {Object.entries(PROFILE_LABELS).map(([key, label]) =>
                profile[key] === undefined || profile[key] === null || profile[key] === '' ? null : (
                  <KeyValue key={key} label={label} value={String(profile[key])} />
                )
              )}
              {Array.isArray(profile.children) && profile.children.length ? (
                <KeyValue
                  label="Children"
                  value={profile.children.map((child: any) => child.full_name).join(', ')}
                />
              ) : null}
            </Card>
          ) : null}

          <Card>
            <SectionHeader title="Password" />
            <Field
              label="New password"
              value={newPassword}
              onChangeText={setNewPassword}
              autoCapitalize="none"
              placeholder="At least 8 characters"
              helper="There is no email reset. You hand the password over yourself."
            />
            <Button title="Set password" variant="secondary" onPress={resetPassword} loading={busy} />
          </Card>

          <Button
            title={user.is_active ? 'Disable account' : 'Enable account'}
            variant={user.is_active ? 'danger' : 'primary'}
            onPress={toggleActive}
            loading={busy}
            fullWidth
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text, flex: 1, paddingRight: spacing.md }
});
