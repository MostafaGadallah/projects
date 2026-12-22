import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { confirmAction, notify } from '../../lib/dialogs';
import { dateLabel } from '../../lib/format';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

const PROFILE_LABELS: Record<string, string> = {
  student_code: 'كود الطالب',
  date_of_birth: 'تاريخ الميلاد',
  grade_level: 'الصف',
  class_name: 'الفصل',
  employee_code: 'كود الموظف',
  specialization: 'المادة اللي بيدرّسها',
  hired_on: 'تاريخ التعيين',
  occupation: 'الوظيفة',
  relationship: 'صلة القرابة'
};

export function UserDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const userId: number = route.params?.userId;

  const detail = useApi(() => api.users.get(userId), [userId]);
  const classes = useApi(() => api.classes.list(), []);
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [assigned, setAssigned] = useState<number[] | null>(null);

  const user = detail.data?.user;
  const profile = detail.data?.profile ?? {};
  const isFloorSupervisor = user?.role_scope === 'assigned';

  useEffect(() => {
    if (isFloorSupervisor && assigned === null) {
      setAssigned((profile.classes ?? []).map((klass: { id: number }) => klass.id));
    }
  }, [isFloorSupervisor, assigned, profile.classes]);

  async function toggleActive() {
    if (!user) return;
    const ok = await confirmAction(
      user.is_active ? 'تقفل الحساب ده؟' : 'تفتح الحساب ده تاني؟',
      user.is_active
        ? `${user.full_name} مش هيقدر يدخل التطبيق لحد ما تفتح الحساب تاني.`
        : `${user.full_name} هيقدر يدخل التطبيق تاني.`,
      user.is_active ? 'اقفل' : 'افتح'
    );
    if (!ok) return;
    setBusy(true);
    setError(undefined);
    try {
      if (user.is_active) await api.users.deactivate(user.id);
      else await api.users.activate(user.id);
      detail.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!user) return;
    const password = newPassword.trim();
    if (password.length < 8) {
      setError('استخدم 8 حروف على الأقل.');
      return;
    }
    const ok = await confirmAction(
      'تحط كلمة مرور جديدة؟',
      `هتسلم كلمة المرور الجديدة لـ ${user.full_name} بنفسك. مفيش إيميل بيتبعت.`,
      'حط كلمة المرور'
    );
    if (!ok) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.users.resetPassword(user.id, password);
      setNewPassword('');
      notify('كلمة المرور اتغيرت', 'سلمها له بنفسك أو على التليفون.');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  function toggleClass(id: number) {
    setAssigned((current) => {
      const list = current ?? [];
      return list.includes(id) ? list.filter((value) => value !== id) : [...list, id];
    });
  }

  async function saveAssignments() {
    if (!user) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.users.setAssignments(user.id, assigned ?? []);
      detail.reload();
      notify('الفصول اتسندت', 'المشرف هيشوف الفصول دي من أول ما يفتح التطبيق.');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title={user?.full_name ?? route.params?.name ?? 'حساب'} onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}
      {detail.loading && !detail.data ? <Loading /> : null}
      {detail.error ? <ErrorNotice message={detail.error} onRetry={detail.reload} /> : null}

      {user ? (
        <>
          <Card>
            <View style={styles.head}>
              <Text style={styles.name}>{user.full_name}</Text>
              <Badge label={user.role_name} tone="primary" />
            </View>
            <KeyValue label="الإيميل" value={user.email} />
            <KeyValue label="الموبايل" value={user.phone ?? '-'} />
            <KeyValue label="الحالة" value={user.is_active ? 'شغال' : 'موقوف'} />
            <KeyValue label="اتضاف" value={dateLabel(user.created_at)} />
          </Card>

          {Object.keys(profile).length ? (
            <Card>
              <SectionHeader title="البيانات" />
              {Object.entries(PROFILE_LABELS).map(([key, label]) =>
                profile[key] === undefined || profile[key] === null || profile[key] === '' ? null : (
                  <KeyValue key={key} label={label} value={String(profile[key])} />
                )
              )}
              {Array.isArray(profile.children) && profile.children.length ? (
                <KeyValue label="الأولاد" value={profile.children.map((child: any) => child.full_name).join(', ')} />
              ) : null}
            </Card>
          ) : null}

          {isFloorSupervisor ? (
            <Card>
              <SectionHeader title="الفصول المسندة" />
              <Text style={styles.hint}>المشرف بيشوف الطلاب والمواد والحضور للفصول دي بس.</Text>
              {(classes.data ?? []).map((klass) => {
                const picked = (assigned ?? []).includes(klass.id);
                return (
                  <Pressable
                    key={klass.id}
                    onPress={() => toggleClass(klass.id)}
                    style={({ pressed }) => [styles.pick, picked && styles.pickOn, pressed && styles.pressed]}
                  >
                    <Text style={styles.pickTitle}>{klass.name}</Text>
                    <Text style={[styles.check, picked && styles.checkOn]}>{picked ? 'مسند' : 'ضيف'}</Text>
                  </Pressable>
                );
              })}
              <Button title="احفظ الفصول" variant="secondary" onPress={saveAssignments} loading={busy} />
            </Card>
          ) : null}

          <Card>
            <SectionHeader title="كلمة المرور" />
            <Field
              label="كلمة مرور جديدة"
              value={newPassword}
              onChangeText={setNewPassword}
              autoCapitalize="none"
              placeholder="8 حروف على الأقل"
              helper="مفيش استرجاع بالإيميل. انت اللي هتسلمها له."
            />
            <Button title="حط كلمة المرور" variant="secondary" onPress={resetPassword} loading={busy} />
          </Card>

          <Button
            title={user.is_active ? 'اقفل الحساب' : 'افتح الحساب'}
            variant={user.is_active ? 'danger' : 'primary'}
            onPress={toggleActive}
            loading={busy}
            fullWidth
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  name: { fontSize: font.h3, fontWeight: '700', color: colors.text, flex: 1, paddingRight: spacing.md },
  hint: { fontSize: font.small, color: colors.textMuted, lineHeight: 18, marginBottom: spacing.sm },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm
  },
  pickOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  pickTitle: { fontSize: font.body, fontWeight: '600', color: colors.text },
  check: { fontSize: font.small, color: colors.textMuted, fontWeight: '700' },
  checkOn: { color: colors.primaryDark }
});
