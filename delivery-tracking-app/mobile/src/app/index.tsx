import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/ui/Placeholders';
import { homePathForRole } from '../lib/roles';

export default function Index() {
  const { user, role, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingState message="Restoring session..." />;
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href={homePathForRole(role) as any} />;
}
