import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface StatusBadgeProps {
  status: string;
  size?: 'small' | 'medium' | 'large';
}

const statusColors: Record<string, { bg: string; text: string }> = {
  PENDING: { bg: '#FEF3C7', text: '#D97706' },
  CONFIRMED: { bg: '#DBEAFE', text: '#2563EB' },
  ASSIGNED: { bg: '#E0E7FF', text: '#4F46E5' },
  PICKED_UP: { bg: '#F3E8FF', text: '#7C3AED' },
  IN_TRANSIT: { bg: '#DDD6FE', text: '#6D28D9' },
  OUT_FOR_DELIVERY: { bg: '#E0F2FE', text: '#0284C7' },
  DELIVERED: { bg: '#D1FAE5', text: '#059669' },
  CANCELLED: { bg: '#FEE2E2', text: '#DC2626' },
  FAILED: { bg: '#FEE2E2', text: '#991B1B' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'medium' }) => {
  const config = statusColors[status] || { bg: '#F3F4F6', text: '#4B5563' };

  const formattedText = status.replace(/_/g, ' ');

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }, styles[size]]}>
      <Text style={[styles.text, { color: config.text }, styles[`text_${size}`]]}>
        {formattedText}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 12,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  small: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  medium: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  large: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  text: {
    fontWeight: '700',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  text_small: {
    fontSize: 10,
  },
  text_medium: {
    fontSize: 12,
  },
  text_large: {
    fontSize: 14,
  },
});
