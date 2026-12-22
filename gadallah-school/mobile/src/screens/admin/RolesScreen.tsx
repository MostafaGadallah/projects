import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { ACCOUNTS, PERMISSIONS, withCount } from '../../lib/plural';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { Select } from '../../components/Select';
import { ErrorNotice, Loading } from '../../components/States';
import { scopeLabel } from '../../lib/labels';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const SCOPES = [
  { label: 'بياناته هو بس', value: 'self', hint: 'الطالب يشوف بياناته هو بس' },
  { label: 'الفصول اللي بيدرّسها', value: 'classes', hint: 'المدرس يشوف الفصول اللي بيدرّسها' },
  { label: 'أولاده', value: 'children', hint: 'ولي الأمر يشوف الأولاد المرتبطين بيه' },
  { label: 'الفصول المسندة له', value: 'assigned', hint: 'مشرف الدور يشوف الفصول اللي تتسند له بس' },
  { label: 'المدرسة كلها', value: 'all', hint: 'زي مستوى الإدارة' }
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
    if (!cleanKey) return setError('اكتب للدور مفتاح قصير بالإنجليزي، زي librarian.');
    if (!name.trim()) return setError('اكتب اسم الدور اللي الناس هتشوفه.');
    if (!scope) return setError('اختار الدور يشوف أنهي بيانات.');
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
        title="الأدوار"
        subtitle="كل نوع حساب مسموح له بإيه"
        right={<Button title={adding ? 'اقفل' : 'دور جديد'} small onPress={() => setAdding((value) => !value)} />}
      />
      {error ? <ErrorNotice message={error} /> : null}
      {roles.error ? <ErrorNotice message={roles.error} onRetry={roles.reload} /> : null}
      {roles.loading && !roles.data ? <Loading /> : null}

      {adding ? (
        <Card>
          <SectionHeader title="دور جديد" />
          <Field label="المفتاح" value={key} onChangeText={setKey} autoCapitalize="none" placeholder="librarian" />
          <Field label="الاسم" value={name} onChangeText={setName} placeholder="أمين المكتبة" />
          <Select label="بيشوف" options={SCOPES} value={scope} onChange={setScope} />
          <Button title="اعمل الدور" onPress={createRole} loading={busy} />
        </Card>
      ) : null}

      <Card>
        {(roles.data ?? []).map((role, index) => (
          <ListRow
            key={role.id}
            title={role.name}
            subtitle={role.description ?? role.key}
            meta={`${withCount(role.user_count, ACCOUNTS)} - ${withCount(role.permissions.length, PERMISSIONS)}`}
            right={<Badge label={scopeLabel(role.scope)} tone={role.scope === 'all' ? 'warning' : 'neutral'} />}
            onPress={() => navigation.navigate('RoleDetail', { roleId: role.id, name: role.name })}
            last={index === (roles.data ?? []).length - 1}
          />
        ))}
      </Card>
      <Text style={styles.footnote}>
        الصلاحيات متسجلة في قاعدة البيانات مش في الكود. غيرها من هنا والسيرفر يمشي عليها من أول طلب بعده.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footnote: { fontSize: font.small, color: colors.textMuted, lineHeight: 19, paddingHorizontal: spacing.xs }
});
