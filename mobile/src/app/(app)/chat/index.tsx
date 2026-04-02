import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const chats = [
  {
    id: '1',
    name: 'Sai',
    lastMessage: "Let's meet tomorrow",
    time: '18:30',
  },
  {
    id: '2',
    name: 'Rahul',
    lastMessage: 'Did you check the event?',
    time: '17:10',
  },
  {
    id: '3',
    name: 'Priya',
    lastMessage: 'Sounds good!',
    time: '16:02',
  },
];

export default function ChatScreen() {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Chat</Text>
        </View>

        {chats.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptySubtitle}>
              Start chatting to connect with people
            </Text>
          </View>
        ) : (
          <View style={styles.listSection}>
            {chats.map((chat) => (
              <Pressable
                key={chat.id}
                onPress={() => {
                  router.push(`/chat/${chat.id}` as Href);
                }}
                style={styles.chatRow}
              >
                <View style={styles.avatar}>
                  <Ionicons name="person-outline" size={20} color="#555" />
                </View>

                <View style={styles.textArea}>
                  <Text style={styles.chatName}>{chat.name}</Text>
                  <Text style={styles.lastMessage}>{chat.lastMessage}</Text>
                </View>

                <Text style={styles.time}>{chat.time}</Text>
              </Pressable>
            ))}
          </View>
        )}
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: 'white',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
  },
  listSection: {
    marginTop: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textArea: {
    flex: 1,
    gap: 2,
  },
  chatName: {
    fontWeight: '600',
  },
  lastMessage: {
    color: '#666',
    fontSize: 14,
  },
  time: {
    fontSize: 12,
    color: '#888',
    textAlign: 'right',
  },
});
