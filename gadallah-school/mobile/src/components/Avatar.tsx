import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { initials } from '../lib/format';
import { colors, font } from '../theme';

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.text, { fontSize: size * 0.36 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  text: { color: colors.primaryDark, fontWeight: '700', fontSize: font.body }
});
