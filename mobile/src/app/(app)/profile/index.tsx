import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  authStore,
  useAuthState,
} from '../../../features/auth/store/auth.store';

type MenuItem = {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color?: string;
  onPress: () => void;
};

export default function ProfileScreen() {
  const { isLoading, user } = useAuthState();
  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || '?';

  const menuItems: MenuItem[] = [
    {
      label: 'Edit Profile',
      icon: 'create-outline',
      onPress: () => {
        router.push('/profile/edit');
      },
    },
    {
      label: 'Connections',
      icon: 'people-outline',
      onPress: () => {
        router.push('/profile/connections');
      },
    },
    {
      label: 'Notifications',
      icon: 'notifications-outline',
      onPress: () => {
        router.push('/profile/notifications');
      },
    },
    {
      label: 'Logout',
      icon: 'log-out-outline',
      color: '#ef4444',
      onPress: () => {
        void authStore.logout();
      },
    },
  ];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Profile</Text>
            </View>

            <View style={styles.profileCard}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatarWrap}>
                  <View style={styles.avatar}>
                    {user?.avatarUrl ? (
                      <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
                    ) : (
                      <Text style={styles.avatarInitial}>{userInitial}</Text>
                    )}
                  </View>

                  <View style={styles.cameraBadge}>
                    <Ionicons name="camera-outline" size={16} color="#2563eb" />
                  </View>
                </View>
              </View>

              <Text style={styles.name}>{user?.name ?? 'Unknown User'}</Text>
              <Text style={styles.email}>{user?.email ?? 'No email'}</Text>
            </View>

            <View style={styles.menuCard}>
              {menuItems.map((item, index) => {
                const isLast = index === menuItems.length - 1;
                const itemColor = item.color ?? '#111';

                return (
                  <Pressable
                    key={item.label}
                    onPress={item.onPress}
                    style={[
                      styles.menuRow,
                      item.color ? styles.logoutRow : null,
                      isLast ? styles.lastMenuRow : null,
                    ]}
                  >
                    <View style={styles.menuLeft}>
                      <Ionicons name={item.icon} size={20} color={itemColor} />
                      <Text
                        style={[
                          styles.menuText,
                          item.color ? styles.logoutText : null,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward-outline"
                      size={18}
                      color={item.color ?? '#999'}
                    />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: 'white',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
  },
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    paddingVertical: 20,
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 10,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontSize: 26,
    fontWeight: '600',
    color: '#475569',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderRadius: 999,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    elevation: 2,
  },
  name: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 8,
  },
  email: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  menuCard: {
    backgroundColor: 'white',
    marginTop: 20,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 40,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
  },
  logoutRow: {
    backgroundColor: '#fef2f2',
  },
  lastMenuRow: {
    borderBottomWidth: 0,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuText: {
    fontSize: 15,
  },
  logoutText: {
    color: '#ef4444',
  },
});
