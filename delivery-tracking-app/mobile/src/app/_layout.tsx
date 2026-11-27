import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/ui/Placeholders';

function RootLayoutNav() {
  const { user, role, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user) {
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
    } else {
      if (inAuthGroup) {
        if (role === 'CUSTOMER') {
          router.replace('/(customer)');
        } else if (role === 'DRIVER') {
          router.replace('/(driver)');
        } else if (role === 'ADMIN') {
          router.replace('/(admin)');
        }
      }
    }
  }, [user, role, isLoading, segments]);

  if (isLoading) {
    return <LoadingState message="Restoring session..." />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)/login" options={{ title: 'Sign In' }} />
      <Stack.Screen name="(auth)/register" options={{ title: 'Register' }} />
      <Stack.Screen name="(customer)/index" options={{ title: 'Customer Dashboard' }} />
      <Stack.Screen name="(customer)/create" options={{ title: 'Create Delivery' }} />
      <Stack.Screen name="(customer)/deliveries" options={{ title: 'My Deliveries' }} />
      <Stack.Screen name="(customer)/delivery/[id]" options={{ title: 'Delivery Details' }} />
      <Stack.Screen name="(customer)/tracking" options={{ title: 'Track Order' }} />
      <Stack.Screen name="(customer)/profile" options={{ title: 'Customer Profile' }} />
      <Stack.Screen name="(driver)/index" options={{ title: 'Driver Dashboard' }} />
      <Stack.Screen name="(driver)/assignments" options={{ title: 'Assignments' }} />
      <Stack.Screen name="(driver)/delivery/[id]" options={{ title: 'Driver Delivery' }} />
      <Stack.Screen name="(driver)/profile" options={{ title: 'Driver Profile' }} />
      <Stack.Screen name="(admin)/index" options={{ title: 'Admin Dashboard' }} />
      <Stack.Screen name="(admin)/drivers" options={{ title: 'Fleet Management' }} />
      <Stack.Screen name="(admin)/deliveries" options={{ title: 'All Deliveries' }} />
      <Stack.Screen name="(admin)/profile" options={{ title: 'Admin Profile' }} />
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
