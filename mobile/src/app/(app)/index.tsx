import { Button, Text, View } from 'react-native';

import { authStore, useAuthState } from '../../features/auth/store/auth.store';

export default function AppHomeScreen() {
  const { user } = useAuthState();

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 16, gap: 12 }}>
      <Text>{`Welcome ${user?.name ?? ''}`}</Text>
      <Button
        onPress={() => {
          void authStore.logout();
        }}
        title="Logout"
      />
    </View>
  );
}
