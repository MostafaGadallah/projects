import React from 'react';
import { Stack } from 'expo-router';
import { stackScreenOptions } from '../../lib/navigation';
import { HeaderBackButton } from '../../components/ui/HeaderBackButton';

export default function DriverLayout() {
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLeft: () => <HeaderBackButton fallback="/driver" />,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="assignments" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ headerShown: false }} />
      <Stack.Screen name="delivery/[id]" options={{ headerShown: true, title: 'Delivery' }} />
    </Stack>
  );
}
