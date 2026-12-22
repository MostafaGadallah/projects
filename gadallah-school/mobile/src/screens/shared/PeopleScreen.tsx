import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function PeopleScreen() {
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const students = useApi(() => api.students.list({ limit: 100, search: search.trim() || undefined }), [search]);
  useRefreshOnFocus(students.reload);

  const rows = students.data?.students ?? [];

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={students.loading} onRefresh={students.reload} tintColor={colors.primary} />
      }
    >
      <AppBar title="Students" subtitle={`${students.data?.total ?? 0} on the roll`} />
      <Field
        placeholder="Search by name or student code"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
      />

      {students.error ? <ErrorNotice message={students.error} onRetry={students.reload} /> : null}
      {students.loading && !students.data ? <Loading /> : null}
      {!students.loading && rows.length === 0 ? (
        <Card>
          <EmptyState title="No students match" message="Try part of a name, or clear the search." />
        </Card>
      ) : null}

      {rows.length ? (
        <Card>
          {rows.map((student, index) => (
            <ListRow
              key={student.student_id}
              title={student.full_name}
              subtitle={`${student.student_code} - ${student.class_name ?? 'no class'}`}
              right={<Avatar name={student.full_name} size={34} />}
              onPress={() =>
                navigation.navigate('ChildDetail', {
                  studentId: student.student_id,
                  name: student.full_name,
                  showFees: false
                })
              }
              last={index === rows.length - 1}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({});
