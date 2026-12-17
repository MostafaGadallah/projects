import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

interface AvatarProps {
  name: string;
  url?: string | null;
  size?: number;
}

export const Avatar: React.FC<AvatarProps> = ({ name, url, size = 44 }) => {
  const initials = name
    ? name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  const avatarStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  if (url) {
    return <Image source={{ uri: url }} style={[styles.image, avatarStyle]} />;
  }

  return (
    <View style={[styles.placeholder, avatarStyle]}>
      <Text style={[styles.initials, { fontSize: Math.max(12, size * 0.4) }]}>{initials}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    backgroundColor: '#334155',
  },
  placeholder: {
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
