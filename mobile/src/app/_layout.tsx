import { QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Slot, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { authStore, useAuthState } from '../features/auth/store/auth.store';
import { queryClient } from '../store/query-client';

export default function RootLayout() {
  const segments = useSegments();
  const authState = useAuthState();

  useEffect(() => {
    void authStore
      .loadUser()
      .then(() => {
        console.log('auth ready');
        console.log(authStore.getState());
      })
      .catch((error) => {
        console.error('auth init failed', error);
      });
  }, []);

  const inAuthGroup = segments[0] === '(auth)';

  return (
    <QueryClientProvider client={queryClient}>
      {authState.isLoading ? null : authState.isAuthenticated ? (
        inAuthGroup ? (
          <Redirect href="/(app)/index" />
        ) : (
          <Slot />
        )
      ) : inAuthGroup ? (
        <Slot />
      ) : (
        <Redirect href="/(auth)/login" />
      )}
    </QueryClientProvider>
  );
}
