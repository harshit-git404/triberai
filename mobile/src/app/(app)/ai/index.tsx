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
import { buttonStyles } from '@/utils/buttonStyles';

type Message = {
  id: string;
  text: string;
  fromUser: boolean;
};

const suggestions = [
  'Suggest weekend plans',
  'Find tech meetups',
  'Fun group activities',
  'Networking ideas',
  'Things to do nearby',
];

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

  const handleSend = async (presetMessage?: string) => {
    const textToSend = (presetMessage ?? input).trim();

    if (!textToSend) {
      return;
    }

    const userMessage = {
      id: Date.now().toString(),
      text: textToSend,
      fromUser: true,
    };

    setMessages((prev) => [...prev, userMessage]);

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
                <Text style={styles.emptyTitle}>Ask AI anything</Text>
                <Text style={styles.emptySubtitle}>
                  Get suggestions, ideas, or help planning events
                </Text>
              </View>
            ) : (
              <View style={styles.messagesWrapper}>
                <ScrollView
                  contentContainerStyle={styles.messagesList}
                  ref={scrollRef}
                  style={styles.messagesContainer}
                >
                  {messages.map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.messageBubble,
                        item.fromUser ? styles.userBubble : styles.aiBubble,
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageText,
                          item.fromUser ? styles.userBubbleText : styles.aiBubbleText,
                        ]}
                      >
                        {item.text}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {messages.length === 0 ? (
              <View style={styles.suggestionsContainer}>
                {suggestions.map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    disabled={loading}
                    onPress={() => {
                      void handleSend(suggestion);
                    }}
                    style={styles.suggestionChip}
                  >
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {loading ? (
              <Text style={styles.loadingText}>AI is thinking...</Text>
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
                onPress={() => {
                  void handleSend();
                }}
                style={[buttonStyles.primaryButton, styles.sendButton]}
              >
                <Text style={buttonStyles.primaryButtonText}>Send</Text>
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
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#64748b',
    textAlign: 'center',
    fontSize: 14,
    marginBottom: 8,
  },
  suggestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 20,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  suggestionChip: {
    backgroundColor: '#eef2ff',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  suggestionText: {
    fontSize: 13,
    color: '#3730a3',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesWrapper: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  messagesList: {
    paddingBottom: 120,
  },
  messageBubble: {
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 8,
    maxWidth: '75%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
    borderBottomRightRadius: 6,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#f1f5f9',
    borderBottomLeftRadius: 6,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  userBubbleText: {
    color: 'white',
  },
  aiBubbleText: {
    color: '#111',
  },
  loadingText: {
    paddingHorizontal: 16,
    marginBottom: 8,
    color: '#64748b',
    fontSize: 12,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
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
    minWidth: 84,
  },
});
