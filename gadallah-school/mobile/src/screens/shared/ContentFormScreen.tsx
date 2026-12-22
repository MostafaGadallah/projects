import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import type { ContentType } from '../../api/types';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice } from '../../components/States';
import { Select } from '../../components/Select';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, radius, spacing } from '../../theme';

const TYPES: { label: string; value: ContentType }[] = [
  { label: 'فيديو', value: 'video' },
  { label: 'ملف', value: 'document' },
  { label: 'واجب', value: 'assignment' },
  { label: 'رابط', value: 'link' }
];

export function ContentFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editingId: number | undefined = route.params?.contentId;

  const [classId, setClassId] = useState<number | null>(route.params?.classId ?? null);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ContentType>('video');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [published, setPublished] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const classes = useApi(() => api.classes.list(), []);
  const klass = useApi(() => (classId ? api.classes.get(classId) : Promise.resolve(null)), [classId]);
  const existing = useApi(() => (editingId ? api.content.get(editingId) : Promise.resolve(null)), [editingId]);

  useEffect(() => {
    const item = existing.data;
    if (!item) return;
    setClassId(item.class_id);
    setSubjectId(item.subject_id);
    setTitle(item.title);
    setType(item.type);
    setUrl(item.url);
    setDescription(item.description ?? '');
    setPublished(item.is_published);
  }, [existing.data]);

  async function save() {
    setError(undefined);
    if (!title.trim()) {
      setError('اكتب عنوان المادة.');
      return;
    }
    if (!classId) {
      setError('اختار الفصل اللي المادة ليه.');
      return;
    }
    if (!/^https?:\/\//i.test(url.trim())) {
      setError('الرابط لازم يبدأ بـ http:// أو https://');
      return;
    }
    setBusy(true);
    try {
      if (editingId) {
        await api.content.update(editingId, {
          title: title.trim(),
          type,
          url: url.trim(),
          description: description.trim(),
          is_published: published
        });
      } else {
        await api.content.create({
          title: title.trim(),
          type,
          url: url.trim(),
          class_id: classId,
          subject_id: subjectId,
          description: description.trim() || undefined,
          is_published: published
        });
      }
      navigation.goBack();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  const subjects = klass.data?.subjects ?? [];

  return (
    <Screen>
      <AppBar title={editingId ? 'تعديل مادة' : 'مادة جديدة'} onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <Field
          label="العنوان"
          value={title}
          onChangeText={setTitle}
          placeholder="مثال: النهايات — مقدمة"
        />
        <Select
          label="الفصل"
          placeholder="اختار الفصل"
          options={(classes.data ?? []).map((entry) => ({ label: entry.name, value: entry.id }))}
          value={classId}
          onChange={setClassId}
          disabled={Boolean(editingId)}
        />
        <Select
          label="المادة"
          placeholder={classId ? 'اختار المادة' : 'اختار الفصل الأول'}
          options={subjects.map((subject) => ({ label: subject.subject, value: subject.subject_id }))}
          value={subjectId}
          onChange={setSubjectId}
          disabled={!classId || Boolean(editingId)}
          helper={editingId ? 'المادة مش بتتغير بعد ما تتضاف.' : undefined}
        />
        <Select label="النوع" options={TYPES} value={type} onChange={setType} />
        <Field
          label="الرابط"
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://..."
          helper="مكان الفيديو أو الملف نفسه. النظام بيحفظ الرابط مش الملف."
        />
        <Field
          label="الوصف"
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="الطالب يعرف إيه قبل ما يفتحه؟"
        />

        <Pressable onPress={() => setPublished((value) => !value)} style={styles.toggle}>
          <View style={[styles.box, published && styles.boxOn]}>
            {published ? <Text style={styles.tick}>{'✓'}</Text> : null}
          </View>
          <Text style={styles.toggleLabel}>ظاهرة للطلاب دلوقتي</Text>
        </Pressable>
      </Card>

      <Button
        title={editingId ? 'احفظ التعديل' : 'ضيف للمكتبة'}
        onPress={save}
        loading={busy}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', alignItems: 'center' },
  box: {
    width: 22,
    height: 22,
    borderRadius: radius.sm - 2,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  tick: { color: colors.textInverse, fontSize: 11, fontWeight: '700' },
  toggleLabel: { fontSize: font.body, color: colors.text }
});
