import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { statusLabel, statusStyle } from '../../lib/status';

interface StatusBadgeProps {
  status: string;
  size?: 'small' | 'large';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'small' }) => {
  const palette = statusStyle(status);

  return (
    <View
      style={[
        styles.badge,
        size === 'large' ? styles.badgeLarge : styles.badgeSmall,
        { backgroundColor: palette.background },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]} numberOfLines={1}>
        {statusLabel(status)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 8,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeLarge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  text: {
    fontWeight: '700',
    fontSize: 14,
  },
});
