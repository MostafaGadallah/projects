import React, { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import type { ContentType } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { shortDate } from '../../lib/format';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, spacing } from '../../theme';

type Filter = 'all' | ContentType;

const TYPE_TONE: Record<string, 'primary' | 'info' | 'warning' | 'neutral'> = {
  video: 'primary',
  document: 'info',
  assignment: 'warning',
  link: 'neutral'
};

const FILTERS: { label: string; value: Filter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Videos', value: 'video' },
  { label: 'Documents', value: 'document' },
  { label: 'Assignments', value: 'assignment' },
  { label: 'Links', value: 'link' }
];

export function ContentListScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { can } = useAuth();
  const classId: number | undefined = route.params?.classId;
  const [filter, setFilter] = useState<Filter>('all');

  const content = useApi(
    () => api.content.list({ class_id: classId, type: filter === 'all' ? undefined : filter }),
    [classId, filter]
  );
  useRefreshOnFocus(content.reload);

  const items = content.data?.items ?? [];

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={content.loading} onRefresh={content.reload} tintColor={colors.primary} />}
    >
      <AppBar
        title="Materials"
        subtitle={classId ? 'Everything shared with this class' : 'Videos, documents and assignments'}
        right={
          can('content.manage') ? (
            <Button
              title="Add"
              small
              onPress={() => navigation.navigate('ContentForm', { classId })}
            />
          ) : undefined
        }
      />

      <Chips options={FILTERS} value={filter} onChange={setFilter} />

      {content.error ? <ErrorNotice message={content.error} onRetry={content.reload} /> : null}
      {content.loading && !content.data ? <Loading /> : null}

      {!content.loading && items.length === 0 ? (
        <Card>
          <EmptyState
            title="Nothing here yet"
            message={can('content.manage') ? 'Add the first video or worksheet for this class.' : 'New material appears here once a teacher adds it.'}
          />
        </Card>
      ) : null}

      {items.length > 0 ? (
        <Card>
          <View style={styles.list}>
            {items.map((item, index) => (
              <ListRow
                key={item.id}
                title={item.title}
                subtitle={`${item.class}${item.subject ? ` · ${item.subject}` : ''}`}
                meta={`${shortDate(item.created_at)}${item.is_published ? '' : ' · draft'}`}
                right={<Badge label={item.type} tone={TYPE_TONE[item.type] ?? 'neutral'} />}
                onPress={() => navigation.navigate('ContentDetail', { contentId: item.id })}
                last={index === items.length - 1}
              />
            ))}
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { marginHorizontal: -spacing.xs }
});
