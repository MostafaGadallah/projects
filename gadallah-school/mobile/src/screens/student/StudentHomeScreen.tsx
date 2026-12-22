import React from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import type { ContentItem } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorNotice, Loading } from '../../components/States';
import { dateLabel, shortDate } from '../../lib/format';
import { contentTypeLabel } from '../../lib/labels';
import { useApi, useRefreshOnFocus } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const TYPE_TONE: Record<string, 'primary' | 'info' | 'warning' | 'neutral'> = {
  video: 'primary',
  document: 'info',
  assignment: 'warning',
  link: 'neutral'
};

export function StudentHomeScreen() {
  const { me } = useAuth();
  const navigation = useNavigation<any>();
  const classes = useApi(() => api.me.classes(), []);
  const content = useApi(() => api.content.list(), []);
  useRefreshOnFocus(classes.reload);
  useRefreshOnFocus(content.reload);

  const myClass = classes.data?.classes?.[0];
  const latest: ContentItem[] = (content.data?.items ?? []).slice(0, 3);
  const firstName = me?.user.full_name.split(' ')[0] ?? '';

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={classes.loading || content.loading}
          onRefresh={() => {
            classes.reload();
            content.reload();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <AppBar title={`أهلاً ${firstName}`} subtitle={dateLabel(new Date().toISOString())} />

      {classes.error ? <ErrorNotice message={classes.error} onRetry={classes.reload} /> : null}
      {content.error ? <ErrorNotice message={content.error} onRetry={content.reload} /> : null}

      {myClass ? (
        <Card onPress={() => navigation.navigate('ClassDetail', { classId: myClass.id, title: myClass.name })}>
          <Text style={styles.cardLabel}>فصلي</Text>
          <Text style={styles.className}>{myClass.name}</Text>
          <Text style={styles.classMeta}>المواد والمدرسين والزمايل</Text>
        </Card>
      ) : (
        <Card>
          <Text style={styles.cardLabel}>فصلي</Text>
          <Text style={styles.classMeta}>لسه متسجلش في فصل. الإدارة تقدر تضيفك.</Text>
        </Card>
      )}

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="كل المواد" variant="secondary" onPress={() => navigation.navigate('Materials')} />
        </View>
        <View style={styles.action}>
          <Button title="فصلي" variant="secondary" onPress={() => navigation.navigate('Classes')} />
        </View>
      </View>

      {me?.profile?.student_id ? (
        <Card>
          <ListRow
            title="حضوري"
            subtitle="غيابي وتأخيري بالمواد"
            onPress={() =>
              navigation.navigate('AttendanceHistory', {
                studentId: me.profile.student_id,
                name: me.user.full_name
              })
            }
            last
          />
        </Card>
      ) : null}

      <SectionHeader title="آخر المواد" />
      <Card>
        {content.loading && !content.data ? <Loading /> : null}
        {!content.loading && latest.length === 0 ? (
          <EmptyState title="لسه مفيش حاجة اتشاركت" message="الفيديوهات والملفات اللي المدرسين بيضيفوها بتظهر هنا." />
        ) : null}
        {latest.map((item, index) => (
          <ListRow
            key={item.id}
            title={item.title}
            subtitle={`${item.subject ?? 'عام'} · ${shortDate(item.created_at)}`}
            right={<Badge label={contentTypeLabel(item.type)} tone={TYPE_TONE[item.type] ?? 'neutral'} />}
            onPress={() => navigation.navigate('ContentDetail', { contentId: item.id })}
            last={index === latest.length - 1}
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardLabel: {
    fontSize: font.small,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    fontWeight: '700'
  },
  className: { fontSize: 22, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  classMeta: { fontSize: font.small, color: colors.textMuted, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  action: { flex: 1 }
});
