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
import { contentTypeLabel } from '../../lib/labels';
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
  { label: 'الكل', value: 'all' },
  { label: 'فيديوهات', value: 'video' },
  { label: 'ملفات', value: 'document' },
  { label: 'واجبات', value: 'assignment' },
  { label: 'روابط', value: 'link' }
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
        title="المواد"
        subtitle={classId ? 'كل اللي اتشارك مع الفصل ده' : 'فيديوهات وملفات وواجبات'}
        onBack={classId ? () => navigation.goBack() : undefined}
        right={
          can('content.manage') ? (
            <Button
              title="ضيف"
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
            title="لسه مفيش حاجة"
            message={can('content.manage') ? 'ضيف أول فيديو أو ورقة للفصل ده.' : 'المواد الجديدة بتظهر هنا أول ما المدرس يضيفها.'}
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
                meta={`${shortDate(item.created_at)}${item.is_published ? '' : ' · مسودة'}`}
                right={<Badge label={contentTypeLabel(item.type)} tone={TYPE_TONE[item.type] ?? 'neutral'} />}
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
