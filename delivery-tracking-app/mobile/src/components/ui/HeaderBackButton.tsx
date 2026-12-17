import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';

interface HeaderBackButtonProps {
  fallback: string;
}

/**
 * Pushed screens always offer a way back. A screen opened by a deep link has no
 * history, so the button falls back to the role's home instead of doing nothing.
 */
export const HeaderBackButton: React.FC<HeaderBackButtonProps> = ({ fallback }) => {
  const router = useRouter();

  return (
    <TouchableOpacity
      style={styles.button}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace(fallback as any);
        }
      }}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
      <View style={styles.chevron} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  chevron: {
    width: 12,
    height: 12,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#2563EB',
    transform: [{ rotate: '45deg' }],
    marginLeft: 4,
  },
});
