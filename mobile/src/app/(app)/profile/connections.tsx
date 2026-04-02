import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ConnectionsTab = 'connections' | 'pending';

export default function ProfileConnectionsScreen() {
  const [tab, setTab] = useState<ConnectionsTab>('connections');

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              router.back();
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back-outline" size={22} color="#111" />
          </Pressable>
          <Text style={styles.title}>Connections</Text>
        </View>

        <View style={styles.tabsRow}>
          <Pressable
            onPress={() => {
              setTab('connections');
            }}
            style={[
              styles.tabButton,
              tab === 'connections' ? styles.activeTabButton : styles.inactiveTabButton,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                tab === 'connections' ? styles.activeTabText : styles.inactiveTabText,
              ]}
            >
              Connections
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setTab('pending');
            }}
            style={[
              styles.tabButton,
              tab === 'pending' ? styles.activeTabButton : styles.inactiveTabButton,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                tab === 'pending' ? styles.activeTabText : styles.inactiveTabText,
              ]}
            >
              Pending
            </Text>
          </Pressable>
        </View>

        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={40} color="#bbb" />
          <Text style={styles.emptyText}>No connections yet</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  container: {
    flex: 1,
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingTop: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: 'white',
    marginBottom: 10,
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
    marginLeft: 8,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 0,
  },
  tabButton: {
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  activeTabButton: {
    backgroundColor: '#1d4ed8',
  },
  inactiveTabButton: {
    backgroundColor: '#f1f5f9',
  },
  tabText: {
    fontSize: 14,
  },
  activeTabText: {
    color: 'white',
  },
  inactiveTabText: {
    color: '#111',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 80,
    gap: 8,
  },
  emptyText: {
    color: '#777',
    fontSize: 14,
  },
});
