import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, spacing } from '../theme';

type Props = {
  title: string;
  subtitle?: string;
  meta?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
};

export function ListRow({ title, subtitle, meta, right, onPress, last }: Props) {
  const content = (
    <View style={[styles.row, !last && styles.divider]}>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : onPress ? <Text style={styles.chevron}>{'‹'}</Text> : null}
    </View>
  );

  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => (pressed ? styles.pressed : undefined)}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  body: { flex: 1 },
  title: { fontSize: font.body, fontWeight: '600', color: colors.text },
  subtitle: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  meta: { fontSize: font.tiny, color: colors.textMuted, marginTop: 4, letterSpacing: 0.3 },
  right: { marginStart: spacing.md, alignItems: 'flex-end' },
  chevron: { color: colors.textMuted, fontSize: font.h3, marginStart: spacing.md },
  pressed: { opacity: 0.6 }
});
