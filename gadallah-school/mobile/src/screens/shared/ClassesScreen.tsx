import React from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function ClassesScreen() {
  const navigation = useNavigation<any>();
  const classes = useApi(() => api.classes.list(), []);
  useRefreshOnFocus(classes.reload);
  const list = classes.data ?? [];

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={classes.loading} onRefresh={classes.reload} tintColor={colors.primary} />}
    >
      <AppBar title="Classes" subtitle="Every class you can see" />
      {classes.error ? <ErrorNotice message={classes.error} onRetry={classes.reload} /> : null}
      {classes.loading && !classes.data ? <Loading /> : null}

      {!classes.loading && list.length === 0 ? (
        <Card>
          <EmptyState title="No classes yet" message="Classes the office creates appear here." />
        </Card>
      ) : null}

      {list.map((klass) => (
        <Card key={klass.id} onPress={() => navigation.navigate('ClassDetail', { classId: klass.id, title: klass.name })}>
          <View style={styles.head}>
            <Text style={styles.name}>{klass.name}</Text>
            <Badge label={`Grade ${klass.grade_level}`} tone="primary" />
          </View>
          <Text style={styles.meta}>
            {klass.student_count} of {klass.capacity} students
            {klass.room ? ` · Room ${klass.room}` : ''}
          </Text>
          {klass.homeroom_teacher ? <Text style={styles.meta}>Homeroom: {klass.homeroom_teacher}</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text },
  meta: { fontSize: font.small, color: colors.textMuted, marginTop: spacing.xs }
});
