import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '../theme';
import { Button } from './Button';

export function Loading({ label }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} />
      {label ? <Text style={styles.muted}>{label}</Text> : null}
    </View>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.error}>
      <Text style={styles.errorTitle}>That did not work</Text>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry ? (
        <View style={styles.retry}>
          <Button title="Try again" variant="secondary" small onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

export function EmptyState({ title, message }: { title: string; message?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyText}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: spacing.xl, alignItems: 'center' },
  muted: { color: colors.textMuted, fontSize: font.small, marginTop: spacing.sm },
  error: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.lg
  },
  errorTitle: { color: colors.danger, fontWeight: '700', fontSize: font.body, marginBottom: 4 },
  errorText: { color: colors.danger, fontSize: font.small, lineHeight: 19 },
  retry: { marginTop: spacing.md, alignItems: 'flex-start' },
  empty: { paddingVertical: spacing.xl, alignItems: 'center' },
  emptyTitle: { fontSize: font.body, fontWeight: '600', color: colors.text },
  emptyText: { fontSize: font.small, color: colors.textMuted, marginTop: 4, textAlign: 'center', lineHeight: 19 }
});
