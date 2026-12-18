import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/ui/Placeholders';
import { homePathForRole, homeSegmentForRole, isRoleSegment } from '../lib/roles';

function RootLayoutNav() {
  const { user, role, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const first = segments[0];
    const inAuthGroup = first === '(auth)';
    const inOwnRoleArea = isRoleSegment(first) && first === homeSegmentForRole(role);

    if (!user) {
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
      return;
    }

    // A signed-in user who lands on another role's area (a stale deep link, a
    // refresh, a browser back) is sent to their own home rather than shown an
    // access-denied string.
    if (!inOwnRoleArea) {
      router.replace(homePathForRole(role) as any);
    }
  }, [user, role, isLoading, segments, router]);

  if (isLoading) {
    return <LoadingState message="Restoring session..." />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="customer" />
      <Stack.Screen name="driver" />
      <Stack.Screen name="admin" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
