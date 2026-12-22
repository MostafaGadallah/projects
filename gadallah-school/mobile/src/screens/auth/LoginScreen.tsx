import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { API_URL } from '../../api/config';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { ErrorNotice } from '../../components/States';
import { messageOf } from '../../lib/useApi';
import { colors, font, radius, spacing } from '../../theme';

const DEMO = [
  { label: 'Admin office', email: 'admin@gadallah.school' },
  { label: 'Teacher', email: 'sara.mansour@gadallah.school' },
  { label: 'Student', email: 'adam.hany@student.gadallah.school' },
  { label: 'Parent', email: 'hany.mostafa@example.com' }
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
      setError('Enter your email and password.');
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
              <Text style={styles.markText}>GS</Text>
            </View>
            <Text style={styles.title}>Gadallah School</Text>
            <Text style={styles.subtitle}>
              Students, parents, teachers and the school office, each with their own view.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign in</Text>
            {error ? <ErrorNotice message={error} /> : null}
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="you@gadallah.school"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Your password"
              onSubmitEditing={submit}
              returnKeyType="go"
            />
            <Button title="Sign in" onPress={submit} loading={busy} fullWidth />
          </View>

          <Text style={styles.demoTitle}>Demo accounts</Text>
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
                <Text style={styles.demoFill}>use</Text>
              </Pressable>
            ))}
            <Text style={styles.demoHint}>
              Seeded demo accounts, password {DEMO_PASSWORD}. Tap one to fill the form.
            </Text>
          </View>

          <Text style={styles.api}>API: {API_URL}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primary },
  fill: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', paddingVertical: spacing.xl },
  mark: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md
  },
  markText: { color: colors.textInverse, fontSize: 24, fontWeight: '700', letterSpacing: 1 },
  title: { color: colors.textInverse, fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  subtitle: {
    color: 'rgba(255,255,255,0.82)',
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
    color: 'rgba(255,255,255,0.75)',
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
  demoEmail: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  demoFill: { color: colors.primary, fontWeight: '700', fontSize: font.small },
  demoHint: { fontSize: font.small, color: colors.textMuted, marginTop: spacing.md, lineHeight: 18 },
  api: { color: 'rgba(255,255,255,0.6)', fontSize: font.tiny, textAlign: 'center' }
});
