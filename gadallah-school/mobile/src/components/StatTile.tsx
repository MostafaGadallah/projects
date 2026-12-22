import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '../theme';

type Props = { label: string; value: string; hint?: string; tone?: 'primary' | 'accent' | 'plain' };

export function StatTile({ label, value, hint, tone = 'plain' }: Props) {
  const palette =
    tone === 'primary'
      ? { background: colors.primary, text: colors.textInverse, hint: '#D7EDE9' }
      : tone === 'accent'
        ? { background: colors.accentSoft, text: colors.accent, hint: colors.textMuted }
        : { background: colors.surface, text: colors.text, hint: colors.textMuted };

  return (
    <View style={[styles.tile, { backgroundColor: palette.background }]}>
      <Text style={[styles.value, { color: palette.text }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.label, { color: palette.hint }]} numberOfLines={2}>
        {label}
      </Text>
      {hint ? <Text style={[styles.hint, { color: palette.hint }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 92,
    justifyContent: 'space-between'
  },
  value: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5 },
  label: { fontSize: font.small, marginTop: spacing.xs },
  hint: { fontSize: font.tiny, marginTop: 2 }
});
