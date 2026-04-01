import { QueryClientProvider } from '@tanstack/react-query';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { authStore, useAuthState } from '../features/auth/store/auth.store';
import { queryClient } from '../store/query-client';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const authState = useAuthState();

  useEffect(() => {
    void authStore.loadUser();
  }, []);

  useEffect(() => {
    if (authState.isLoading) {
      return;
    }

    const inAuthGroup = segments[0] === '(auth)';
    const inAppGroup = segments[0] === '(app)';

    if (authState.isAuthenticated) {
      if (!inAppGroup) {
        router.replace('/(app)/chat');
      }
      return;
    }

    if (!inAuthGroup) {
      router.replace('/(auth)/login');
    }
  }, [authState.isAuthenticated, authState.isLoading, router, segments]);

  return (
    <QueryClientProvider client={queryClient}>
      {authState.isLoading ? null : <Slot />}
    </QueryClientProvider>
  );
}
