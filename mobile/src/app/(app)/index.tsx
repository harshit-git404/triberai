import { Pressable, StyleSheet, Text, View } from 'react-native';

import { authStore, useAuthState } from '../../features/auth/store/auth.store';

export default function AppHomeScreen() {
  const { user } = useAuthState();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{`Welcome ${user?.name ?? ''}`}</Text>
      <Pressable
        onPress={() => {
          void authStore.logout();
        }}
        style={styles.button}
      >
        <Text>Logout</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  button: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    alignItems: 'center',
  },
});
