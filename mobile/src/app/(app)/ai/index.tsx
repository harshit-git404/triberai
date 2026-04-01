import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sendMessageToAI } from '@/features/ai/api/ai.api';

type Message = {
  id: string;
  text: string;
  fromUser: boolean;
};

export default function AiScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (messages.length === 0) {
      return;
    }

    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) {
      return;
    }

    const userMessage = {
      id: Date.now().toString(),
      text: input,
      fromUser: true,
    };

    setMessages((prev) => [...prev, userMessage]);

    const textToSend = input;

    setInput('');

    try {
      setLoading(true);

      const response = await sendMessageToAI(textToSend);

      const aiMessage = {
        id: (Date.now() + 1).toString(),
        text: response?.message || 'No response',
        fromUser: false,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.log('AI send error', error);

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          text: 'Something went wrong. Try again.',
          fromUser: false,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'android' ? 'height' : 'padding'}
          style={styles.keyboardContainer}
        >
          <View style={styles.content}>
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
              <ScrollView
                contentContainerStyle={styles.messagesList}
                ref={scrollRef}
                style={styles.messagesContainer}
              >
                {messages.map((item) => (
                  <View
                    key={item.id}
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
                ))}
              </ScrollView>
            )}

            {loading ? (
              <Text style={styles.loadingText}>Loading...</Text>
            ) : null}

            <View style={styles.inputRow}>
              <TextInput
                onChangeText={setInput}
                placeholder="Ask the AI agent"
                style={styles.input}
                value={input}
              />

              <Pressable
                disabled={loading}
                onPress={handleSend}
                style={styles.sendButton}
              >
                <Ionicons name="send" size={16} color="white" />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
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
  },
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  content: {
    flex: 1,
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
    padding: 16,
    paddingBottom: 120,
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
  loadingText: {
    paddingHorizontal: 12,
    paddingTop: 4,
    color: '#666',
    fontSize: 12,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    paddingBottom: 24,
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
