import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';

interface SkeletonProps {
  rows?: number;
}

const SkeletonRow: React.FC = () => (
  <View style={styles.row}>
    <View style={styles.lineWide} />
    <View style={styles.lineNarrow} />
  </View>
);

/** Placeholder rows that mirror the list they replace, shown after a short delay. */
export const SkeletonList: React.FC<SkeletonProps> = ({ rows = 3 }) => {
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.container, { opacity }]} accessibilityLabel="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonRow key={index} />
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  row: {
    height: 88,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    padding: 16,
    justifyContent: 'center',
    gap: 10,
  },
  lineWide: {
    height: 14,
    width: '60%',
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
  lineNarrow: {
    height: 12,
    width: '40%',
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
});
