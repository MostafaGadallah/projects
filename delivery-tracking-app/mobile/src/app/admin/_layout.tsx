import React from 'react';
import { Stack } from 'expo-router';
import { stackScreenOptions } from '../../lib/navigation';
import { HeaderBackButton } from '../../components/ui/HeaderBackButton';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLeft: () => <HeaderBackButton fallback="/admin" />,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="deliveries" options={{ headerShown: false }} />
      <Stack.Screen name="drivers" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ headerShown: false }} />
    </Stack>
  );
}
