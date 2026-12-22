import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { notify } from '../../lib/dialogs';
import { permissionLabel, scopeLabel } from '../../lib/labels';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, radius, spacing } from '../../theme';

// Permission keys group by their prefix (attendance.read, attendance.manage...),
// and each group reads in Arabic.
const GROUP_LABELS: Record<string, string> = {
  everything: 'كل الصلاحيات',
  users: 'الحسابات',
  academic: 'الدراسة',
  students: 'الطلاب',
  children: 'الأولاد',
  classes: 'الفصول',
  attendance: 'الحضور',
  content: 'المواد',
  invoices: 'المصروفات',
  reports: 'التقارير',
  audit: 'سجل التغييرات',
  settings: 'الإعدادات'
};

export function RoleDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const roleId: number = route.params?.roleId;

  const roles = useApi(() => api.roles.list(), []);
  const permissions = useApi(() => api.roles.permissions(), []);
  const role = (roles.data ?? []).find((entry) => entry.id === roleId);

  const [picked, setPicked] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);

  const current = picked ?? role?.permissions ?? [];

  // Groups are permission-key prefixes, so the heading is a translated label
  // rather than the identifier itself.
  const grouped = useMemo(() => {
    const map = new Map<string, { key: string; description: string | null }[]>();
    for (const permission of permissions.data ?? []) {
      const group = permission.key === '*' ? 'everything' : permission.key.split('.')[0];
      map.set(group, [...(map.get(group) ?? []), { key: permission.key, description: permission.description }]);
    }
    return [...map.entries()];
  }, [permissions.data]);

  function toggle(permissionKey: string) {
    setSaved(false);
    setPicked((value) => {
      const list = value ?? role?.permissions ?? [];
      return list.includes(permissionKey)
        ? list.filter((entry) => entry !== permissionKey)
        : [...list, permissionKey];
    });
  }

  async function save() {
    setBusy(true);
    setError(undefined);
    try {
      await api.roles.setPermissions(roleId, current);
      setPicked(null);
      setSaved(true);
      roles.reload();
      notify('الصلاحيات اتحفظت', 'أي حساب بالدور ده هيشوف التغيير على طول.');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar
        title={role?.name ?? route.params?.name ?? 'دور'}
        subtitle={scopeLabel(role?.scope)}
        onBack={() => navigation.goBack()}
      />
      {error ? <ErrorNotice message={error} /> : null}
      {roles.loading && !role ? <Loading /> : null}

      {grouped.map(([group, items]) => (
        <Card key={group}>
          <SectionHeader title={GROUP_LABELS[group] ?? group} />
          {items.map((permission) => {
            const on = current.includes(permission.key);
            return (
              <Pressable
                key={permission.key}
                onPress={() => toggle(permission.key)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.body}>
                  <Text style={styles.key}>{permissionLabel(permission.key)}</Text>
                  {permission.description ? <Text style={styles.desc}>{permission.description}</Text> : null}
                </View>
                <View style={[styles.switch, on && styles.switchOn]}>
                  <View style={[styles.knob, on && styles.knobOn]} />
                </View>
              </Pressable>
            );
          })}
        </Card>
      ))}

      {role?.scope === 'all' ? (
        <Text style={styles.warning}>
          الدور ده بيشوف المدرسة كلها. متديش له غير صلاحيات كنت هتديها للمدير.
        </Text>
      ) : null}

      <Button
        title={saved ? 'اتحفظت' : 'احفظ الصلاحيات'}
        onPress={save}
        loading={busy}
        disabled={picked === null}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  pressed: { opacity: 0.7 },
  body: { flex: 1, paddingRight: spacing.md },
  key: { fontSize: font.body, color: colors.text, fontWeight: '600' },
  desc: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  switch: {
    width: 44,
    height: 26,
    borderRadius: radius.pill ?? 13,
    backgroundColor: colors.surfaceMuted,
    padding: 3,
    justifyContent: 'center'
  },
  switchOn: { backgroundColor: colors.primary },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.surface },
  knobOn: { alignSelf: 'flex-end' },
  warning: { fontSize: font.small, color: colors.warning, lineHeight: 19, marginBottom: spacing.md }
});
