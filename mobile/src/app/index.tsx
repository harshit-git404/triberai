import { useEffect } from 'react';

import { authStore } from '../features/auth/store/auth.store';

export default function IndexRoute() {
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

  return null;
}
