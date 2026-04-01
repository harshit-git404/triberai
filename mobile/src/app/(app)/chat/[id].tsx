import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const chatNames: Record<string, string> = {
  '1': 'Sai',
  '2': 'Rahul',
  '3': 'Priya',
};

const initialMessages = [
  {
    id: '1',
    text: 'Hey',
    fromMe: false,
  },
  {
    id: '2',
    text: 'Are you coming to the event?',
    fromMe: false,
  },
  {
    id: '3',
    text: 'Yes, see you there!',
    fromMe: true,
  },
];

type Message = {
  id: string;
  text: string;
  fromMe: boolean;
};

export default function ChatDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const chatId = Array.isArray(id) ? id[0] : id;
  const chatName = useMemo(
    () => (chatId ? chatNames[chatId] ?? `Chat ${chatId}` : 'Chat'),
    [chatId],
  );

  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [messageText, setMessageText] = useState('');

  function handleSend() {
    const trimmedMessage = messageText.trim();

    if (!trimmedMessage) {
      return;
    }

    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: `${Date.now()}`,
        text: trimmedMessage,
        fromMe: true,
      },
    ]);
    setMessageText('');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              router.back();
            }}
          >
            <Text style={styles.backArrow}>←</Text>
          </Pressable>

          <Text style={styles.title}>{chatName}</Text>
        </View>

        <FlatList
          contentContainerStyle={styles.messagesList}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={[
                styles.messageRow,
                item.fromMe ? styles.messageRowMe : styles.messageRowOther,
              ]}
            >
              <View
                style={[
                  styles.messageBubble,
                  item.fromMe ? styles.messageBubbleMe : styles.messageBubbleOther,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    item.fromMe ? styles.messageTextMe : null,
                  ]}
                >
                  {item.text}
                </Text>
              </View>
            </View>
          )}
          style={styles.messagesContainer}
        />

        <View style={styles.inputRow}>
          <TextInput
            onChangeText={setMessageText}
            placeholder="Type a message"
            style={styles.input}
            value={messageText}
          />

          <Pressable
            onPress={handleSend}
            style={styles.sendButton}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  keyboardContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
  },
  backArrow: {
    fontSize: 22,
  },
  title: {
    fontWeight: '600',
    fontSize: 18,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
  },
  messageRow: {
    width: '100%',
  },
  messageRowMe: {
    alignItems: 'flex-end',
  },
  messageRowOther: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: '75%',
  },
  messageBubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#1d4ed8',
  },
  messageBubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: '#f1f5f9',
  },
  messageText: {
    color: '#111',
  },
  messageTextMe: {
    color: 'white',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 10,
  },
  sendButton: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 10,
  },
  sendButtonText: {
    color: 'white',
  },
});
