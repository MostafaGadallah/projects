import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { API_URL } from '../../api/config';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { ErrorNotice } from '../../components/States';
import { messageOf } from '../../lib/useApi';
import { colors, font, radius, spacing } from '../../theme';

const DEMO = [
  { label: 'الإدارة', email: 'admin@gadallah.school' },
  { label: 'مدرس', email: 'sara.mansour@gadallah.school' },
  { label: 'طالب', email: 'adam.hany@student.gadallah.school' },
  { label: 'ولي أمر', email: 'hany.mostafa@example.com' }
];

const DEMO_PASSWORD = 'Passw0rd!';

export function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function submit() {
    if (!email.trim() || !password) {
      setError('اكتب الإيميل وكلمة المرور.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.mark}>
              <Image source={require('../../../assets/logo.png')} style={styles.markImage} resizeMode="contain" />
            </View>
            <Text style={styles.title}>مدارس جادالله</Text>
            <Text style={styles.subtitle}>
              الطلاب وأولياء الأمور والمدرسين وإدارة المدرسة، كل واحد له شاشته.
            </Text>
            <View style={styles.rule} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>تسجيل الدخول</Text>
            {error ? <ErrorNotice message={error} /> : null}
            <Field
              label="الإيميل"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="you@gadallah.school"
            />
            <Field
              label="كلمة المرور"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="كلمة المرور"
              onSubmitEditing={submit}
              returnKeyType="go"
            />
            <Button title="دخول" onPress={submit} loading={busy} fullWidth />
          </View>

          <Text style={styles.demoTitle}>حسابات للتجربة</Text>
          <View style={styles.card}>
            {DEMO.map((account, index) => (
              <Pressable
                key={account.email}
                onPress={() => {
                  setEmail(account.email);
                  setPassword(DEMO_PASSWORD);
                  setError(undefined);
                }}
                style={[styles.demoRow, index < DEMO.length - 1 && styles.demoDivider]}
              >
                <View style={styles.demoText}>
                  <Text style={styles.demoLabel}>{account.label}</Text>
                  <Text style={styles.demoEmail}>{account.email}</Text>
                </View>
                <Text style={styles.demoFill}>استخدم</Text>
              </Pressable>
            ))}
            <Text style={styles.demoHint}>
              حسابات تجريبية، كلمة المرور {DEMO_PASSWORD}. دوس على واحد يملّي الخانات.
            </Text>
          </View>

          {null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    // A phone screen on a wide browser window keeps one readable column.
    ...(Platform.OS === 'web' ? { width: '100%', maxWidth: 640, alignSelf: 'center' } : null)
  },
  hero: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg
  },
  mark: {
    width: 104,
    height: 104,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    marginBottom: spacing.md
  },
  markImage: { width: '100%', height: '100%' },
  title: { color: colors.textInverse, fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  rule: { width: 44, height: 3, borderRadius: 2, backgroundColor: colors.accent, marginTop: spacing.md },
  subtitle: {
    color: 'rgba(251,249,243,0.78)',
    fontSize: font.body,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 21,
    paddingHorizontal: spacing.lg
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg
  },
  cardTitle: { fontSize: font.h3, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  demoTitle: {
    color: colors.textMuted,
    fontSize: font.small,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs
  },
  demoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  demoDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  demoText: { flex: 1 },
  demoLabel: { fontSize: font.body, fontWeight: '600', color: colors.text },
  demoEmail: { fontSize: font.small, color: colors.textMuted, marginTop: 2, textAlign: 'right' },
  demoFill: { color: colors.primary, fontWeight: '700', fontSize: font.small },
  demoHint: { fontSize: font.small, color: colors.textMuted, marginTop: spacing.md, lineHeight: 18 },
  api: { color: colors.textMuted, fontSize: font.tiny, textAlign: 'center' }
});
