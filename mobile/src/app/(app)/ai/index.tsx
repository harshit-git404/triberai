import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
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

type Message = {
  id: string;
  text: string;
  fromUser: boolean;
};

export default function AiScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');

  function handleSend() {
    const trimmedMessage = messageText.trim();

    if (!trimmedMessage) {
      return;
    }

    const userMessage: Message = {
      id: `${Date.now()}`,
      text: trimmedMessage,
      fromUser: true,
    };

    setMessages((currentMessages) => [...currentMessages, userMessage]);
    setMessageText('');

    setTimeout(() => {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `${Date.now()}-ai`,
          text: 'That sounds interesting. Tell me more.',
          fromUser: false,
        },
      ]);
    }, 500);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'android' ? 'height' : 'padding'}
        style={styles.keyboardContainer}
      >
        <View style={styles.header}>
          <Text style={styles.title}>AI Agent</Text>
        </View>

        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="sparkles-outline" size={40} color="#1d4ed8" />
            <Text style={styles.emptyTitle}>Ask me anything</Text>
            <Text style={styles.emptySubtitle}>
              I can help you discover events, plan meetups, and more.
            </Text>
          </View>
        ) : (
          <FlatList
            contentContainerStyle={styles.messagesList}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.messageRow,
                  item.fromUser ? styles.messageRowUser : styles.messageRowAi,
                ]}
              >
                <View
                  style={[
                    styles.messageBubble,
                    item.fromUser ? styles.userBubble : styles.aiBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      item.fromUser ? styles.userBubbleText : null,
                    ]}
                  >
                    {item.text}
                  </Text>
                </View>
              </View>
            )}
            style={styles.messagesContainer}
          />
        )}

        <View style={styles.inputRow}>
          <TextInput
            onChangeText={setMessageText}
            placeholder="Ask the AI agent"
            style={styles.input}
            value={messageText}
          />

          <Pressable
            onPress={handleSend}
            style={styles.sendButton}
          >
            <Ionicons name="send" size={16} color="white" />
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 80,
    gap: 6,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  emptySubtitle: {
    color: '#666',
    textAlign: 'center',
    fontSize: 14,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  messageRow: {
    width: '100%',
  },
  messageRowUser: {
    alignItems: 'flex-end',
  },
  messageRowAi: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: '80%',
  },
  userBubble: {
    backgroundColor: '#1d4ed8',
    alignSelf: 'flex-end',
  },
  aiBubble: {
    backgroundColor: '#f1f5f9',
    alignSelf: 'flex-start',
  },
  messageText: {
    color: '#111',
  },
  userBubbleText: {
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
});
