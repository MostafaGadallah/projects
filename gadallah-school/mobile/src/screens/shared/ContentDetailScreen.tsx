import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthContext';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { confirmAction, notify } from '../../lib/dialogs';
import { dateTimeLabel } from '../../lib/format';
import { contentTypeLabel } from '../../lib/labels';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function ContentDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { me, can } = useAuth();
  const contentId: number = route.params.contentId;
  const [busy, setBusy] = useState(false);

  const item = useApi(() => api.content.get(contentId), [contentId]);
  const data = item.data;

  const isOwner = data?.created_by === me?.user.id;
  const canEdit = Boolean(data) && (can('*') || can('content.manage')) && (me?.access.scope === 'all' || isOwner);

  async function open() {
    if (!data) return;
    const supported = await Linking.canOpenURL(data.url);
    if (!supported) {
      notify('الرابط مش بيفتح', data.url);
      return;
    }
    await Linking.openURL(data.url);
  }

  async function remove() {
    if (!data) return;
    const confirmed = await confirmAction('تشيل المادة دي؟', `"${data.title}" هتختفي من مكتبة الفصل.`);
    if (!confirmed) return;
    setBusy(true);
    try {
      await api.content.remove(data.id);
      navigation.goBack();
    } catch (err) {
      notify('معرفناش نشيلها', messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title="مادة" onBack={() => navigation.goBack()} />
      {item.error ? <ErrorNotice message={item.error} onRetry={item.reload} /> : null}
      {item.loading && !data ? <Loading /> : null}

      {data ? (
        <>
          <Card>
            <View style={styles.badges}>
              <Badge label={contentTypeLabel(data.type)} tone="primary" />
              {data.is_published ? null : <Badge label="مسودة" tone="warning" />}
            </View>
            <Text style={styles.title}>{data.title}</Text>
            {data.description ? <Text style={styles.description}>{data.description}</Text> : null}
            <View style={styles.buttons}>
              <Button title="افتح الرابط" onPress={open} fullWidth />
            </View>
          </Card>

          <SectionHeader title="التفاصيل" />
          <Card>
            <KeyValue label="الفصل" value={data.class} />
            <KeyValue label="المادة" value={data.subject ?? 'عام'} />
            <KeyValue label="اتضافت بواسطة" value={data.created_by_name ?? 'إدارة المدرسة'} />
            <KeyValue label="اتضافت" value={dateTimeLabel(data.created_at)} />
            <KeyValue label="الرابط" value={data.url} />
          </Card>

          {canEdit ? (
            <View style={styles.actions}>
              <View style={styles.action}>
                <Button
                  title="تعديل"
                  variant="secondary"
                  onPress={() => navigation.navigate('ContentForm', { contentId: data.id, classId: data.class_id })}
                />
              </View>
              <View style={styles.action}>
                <Button title="شيل" variant="danger" loading={busy} onPress={remove} />
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, letterSpacing: -0.3 },
  description: { fontSize: font.body, color: colors.textMuted, lineHeight: 22, marginTop: spacing.sm },
  buttons: { marginTop: spacing.lg },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1 }
});
