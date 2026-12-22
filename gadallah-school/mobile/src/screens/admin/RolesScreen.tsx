import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { Select } from '../../components/Select';
import { ErrorNotice, Loading } from '../../components/States';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const SCOPES = [
  { label: 'Own record only', value: 'self', hint: 'A student sees only their own data' },
  { label: 'Their classes', value: 'classes', hint: 'A teacher sees the classes they teach' },
  { label: 'Their children', value: 'children', hint: 'A parent sees the children linked to them' },
  { label: 'Whole school', value: 'all', hint: 'Admin level access' }
];

export function RolesScreen() {
  const navigation = useNavigation<any>();
  const roles = useApi(() => api.roles.list(), []);

  const [adding, setAdding] = useState(false);
  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [scope, setScope] = useState<string | null>('self');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function createRole() {
    setError(undefined);
    const cleanKey = key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanKey) return setError('Give the role a short key, like librarian.');
    if (!name.trim()) return setError('Give the role a name people will read.');
    if (!scope) return setError('Pick what data the role can see.');
    setBusy(true);
    try {
      await api.roles.create({ key: cleanKey, name: name.trim(), scope, permissions: [] });
      setAdding(false);
      setKey('');
      setName('');
      roles.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar
        title="Roles"
        subtitle="What each account type is allowed to do"
        right={<Button title={adding ? 'Close' : 'New role'} small onPress={() => setAdding((value) => !value)} />}
      />
      {error ? <ErrorNotice message={error} /> : null}
      {roles.error ? <ErrorNotice message={roles.error} onRetry={roles.reload} /> : null}
      {roles.loading && !roles.data ? <Loading /> : null}

      {adding ? (
        <Card>
          <SectionHeader title="New role" />
          <Field label="Key" value={key} onChangeText={setKey} autoCapitalize="none" placeholder="librarian" />
          <Field label="Name" value={name} onChangeText={setName} placeholder="Librarian" />
          <Select label="Sees" options={SCOPES} value={scope} onChange={setScope} />
          <Button title="Create role" onPress={createRole} loading={busy} />
        </Card>
      ) : null}

      <Card>
        {(roles.data ?? []).map((role, index) => (
          <ListRow
            key={role.id}
            title={role.name}
            subtitle={role.description ?? role.key}
            meta={`${role.user_count} account${role.user_count === 1 ? '' : 's'} - ${role.permissions.length} permission${
              role.permissions.length === 1 ? '' : 's'
            }`}
            right={<Badge label={role.scope} tone={role.scope === 'all' ? 'warning' : 'neutral'} />}
            onPress={() => navigation.navigate('RoleDetail', { roleId: role.id, name: role.name })}
            last={index === (roles.data ?? []).length - 1}
          />
        ))}
      </Card>
      <Text style={styles.footnote}>
        Permissions are rows in the database, not code. Change them here and the API follows on the next request.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footnote: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, paddingHorizontal: spacing.xs }
});
