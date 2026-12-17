import React from 'react';
import { Stack } from 'expo-router';
import { stackScreenOptions } from '../../lib/navigation';
import { HeaderBackButton } from '../../components/ui/HeaderBackButton';

export default function CustomerLayout() {
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLeft: () => <HeaderBackButton fallback="/customer" />,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="deliveries" options={{ headerShown: false }} />
      <Stack.Screen name="tracking" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ headerShown: false }} />
      <Stack.Screen name="create" options={{ headerShown: true, title: 'New delivery' }} />
      <Stack.Screen name="delivery/[id]" options={{ headerShown: true, title: 'Delivery' }} />
    </Stack>
  );
}
