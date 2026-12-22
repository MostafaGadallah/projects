import React, { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function PeopleScreen() {
  const navigation = useNavigation<any>();
  const [role, setRole] = useState<string>('all');
  const [search, setSearch] = useState('');

  const roles = useApi(() => api.roles.list(), []);
  const users = useApi(() => api.users.list({}), []);
  useRefreshOnFocus(users.reload);

  const chips = useMemo(
    () => [{ label: 'Everyone', value: 'all' }, ...(roles.data ?? []).map((entry) => ({ label: entry.name, value: entry.key }))],
    [roles.data]
  );

  const filtered = (users.data?.users ?? []).filter((user) => {
    const matchesRole = role === 'all' || user.role === role;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term || user.full_name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term);
    return matchesRole && matchesSearch;
  });

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={users.loading} onRefresh={users.reload} tintColor={colors.primary} />}
    >
      <AppBar
        title="People"
        subtitle="Every account in the school"
        right={<Button title="Add" small onPress={() => navigation.navigate('UserForm')} />}
      />

      <Field placeholder="Search by name or email" value={search} onChangeText={setSearch} autoCapitalize="none" />
      <Chips options={chips} value={role} onChange={setRole} />

      {users.error ? <ErrorNotice message={users.error} onRetry={users.reload} /> : null}
      {users.loading && !users.data ? <Loading /> : null}

      {!users.loading && filtered.length === 0 ? (
        <Card>
          <EmptyState title="Nobody matches" message="Try another name, or add the account." />
        </Card>
      ) : null}

      {filtered.length > 0 ? (
        <Card>
          {filtered.map((user, index) => (
            <ListRow
              key={user.id}
              title={user.full_name}
              subtitle={user.email}
              meta={user.is_active ? undefined : 'disabled'}
              right={
                <View style={styles.right}>
                  <Avatar name={user.full_name} size={32} />
                  <Badge label={user.role_name} tone={user.is_active ? 'primary' : 'neutral'} />
                </View>
              }
              onPress={() => navigation.navigate('UserDetail', { userId: user.id, name: user.full_name })}
              last={index === filtered.length - 1}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  right: { alignItems: 'flex-end', gap: 6 }
});
