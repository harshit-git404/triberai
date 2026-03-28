import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { aiService, AIConverseResponse } from '../../services/aiService';

interface Message {
  id: string;
  text: string;
  isAi: boolean;
  timestamp: string;
}

// Action proposal card shown when AI proposes an action that needs user approval
const ActionProposalCard: React.FC<{
  proposal: NonNullable<AIConverseResponse['actionProposal']>;
  onApprove: () => void;
  onDecline: () => void;
  disabled: boolean;
}> = ({ proposal, onApprove, onDecline, disabled }) => (
  <View style={styles.proposalCard}>
    <Text style={styles.proposalTitle}>Action Required</Text>
    <Text style={styles.proposalExplanation}>{proposal.explanation}</Text>
    <View style={styles.proposalDetails}>
      <Text style={styles.proposalDetailText}>
        <Text style={{ fontWeight: '700' }}>Tool: </Text>{proposal.toolName}
      </Text>
      <Text style={styles.proposalDetailText}>
        <Text style={{ fontWeight: '700' }}>Args: </Text>
        {JSON.stringify(proposal.toolArgs)}
      </Text>
    </View>
    <View style={styles.proposalButtons}>
      <TouchableOpacity
        style={[styles.proposalBtn, styles.proposalBtnDecline]}
        onPress={onDecline}
        disabled={disabled}
      >
        <Text style={styles.proposalBtnDeclineText}>Decline</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.proposalBtn, styles.proposalBtnApprove, disabled && styles.btnDisabled]}
        onPress={onApprove}
        disabled={disabled}
      >
        <Text style={styles.proposalBtnApproveText}>Approve</Text>
      </TouchableOpacity>
    </View>
  </View>
);

export const AIAgentScreen: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      text: "Hi! I'm your social agent. What's on your mind today?",
      isAi: true,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [actionProposal, setActionProposal] = useState<AIConverseResponse['actionProposal']>();
  const [suggestions, setSuggestions] = useState<string[]>([
    'Find events near me',
    'Who is at Philz?',
    'Create a study group',
    'Plan a dinner tonight',
  ]);
  const flatListRef = useRef<FlatList>(null);

  const addAiMessage = (text: string) => {
    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), text, isAi: true, timestamp: new Date().toISOString() },
    ]);
  };

  const chatMutation = useMutation({
    mutationFn: ({ message, convId }: { message: string; convId?: string }) =>
      aiService.sendMessage(message, convId),
    onSuccess: (data) => {
      setConversationId(data.conversationId);
      addAiMessage(data.message);
      if (data.actionProposal) setActionProposal(data.actionProposal);
      if ((data as any).suggested_actions?.length) {
        setSuggestions((data as any).suggested_actions);
      }
    },
    onError: () => {
      addAiMessage("Sorry, I'm having trouble connecting right now. Please try again.");
    },
  });

  const executeMutation = useMutation({
    mutationFn: ({ action, convId }: { action: NonNullable<AIConverseResponse['actionProposal']>; convId: string }) =>
      aiService.executeAction(action, convId),
    onSuccess: (data) => {
      addAiMessage(data.message);
      setActionProposal(undefined);
    },
    onError: () => {
      addAiMessage('I failed to perform that action. Please try again.');
      setActionProposal(undefined);
    },
  });

  const handleSend = (text?: string) => {
    const messageText = text || inputText;
    if (!messageText.trim() || chatMutation.isPending) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), text: messageText, isAi: false, timestamp: new Date().toISOString() },
    ]);
    setInputText('');
    chatMutation.mutate({ message: messageText, convId: conversationId });
  };

  const handleApprove = () => {
    if (!actionProposal || !conversationId) return;
    executeMutation.mutate({ action: actionProposal, convId: conversationId });
  };

  const handleDecline = async () => {
    setActionProposal(undefined);
    if (conversationId) {
      try { await aiService.declineAction(conversationId); } catch { /* ignore */ }
    }
    addAiMessage("Okay, I won't do that. What would you like to do instead?");
  };

  const isLoading = chatMutation.isPending || executeMutation.isPending;

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages, actionProposal]);

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[styles.messageContainer, item.isAi ? styles.messageLeft : styles.messageRight]}>
      <View style={[styles.messageBubble, item.isAi ? styles.messageBubbleAi : styles.messageBubbleUser]}>
        <Text style={styles.messageText}>{item.text}</Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        ListFooterComponent={
          <>
            {actionProposal && (
              <ActionProposalCard
                proposal={actionProposal}
                onApprove={handleApprove}
                onDecline={handleDecline}
                disabled={isLoading}
              />
            )}
            {isLoading && (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>AI is thinking...</Text>
              </View>
            )}
          </>
        }
      />

      {/* Suggestions */}
      {suggestions.length > 0 && !actionProposal && (
        <View style={styles.suggestionsContainer}>
          <FlatList
            horizontal
            data={suggestions}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.suggestionButton} onPress={() => handleSend(item)}>
                <Text style={styles.suggestionText}>{item}</Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item, index) => index.toString()}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsList}
          />
        </View>
      )}

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder={actionProposal ? 'Approve or decline the action above' : 'Type a command...'}
          placeholderTextColor="#9ca3af"
          multiline
          editable={!actionProposal}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || isLoading || !!actionProposal) && styles.sendButtonDisabled]}
          onPress={() => handleSend()}
          disabled={!inputText.trim() || isLoading || !!actionProposal}
        >
          <Text style={styles.sendButtonText}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  messagesList: {
    padding: 16,
  },
  // Action proposal card
  proposalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  proposalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  proposalExplanation: {
    fontSize: 13,
    color: '#4b5563',
    marginBottom: 10,
    lineHeight: 18,
  },
  proposalDetails: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
  },
  proposalDetailText: {
    fontSize: 11,
    color: '#374151',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  proposalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  proposalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  proposalBtnDecline: {
    backgroundColor: '#e5e7eb',
  },
  proposalBtnDeclineText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  proposalBtnApprove: {
    backgroundColor: '#2563eb',
  },
  proposalBtnApproveText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  messageContainer: {
    marginBottom: 12,
  },
  messageLeft: {
    alignItems: 'flex-start',
  },
  messageRight: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    maxWidth: '85%',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  messageBubbleAi: {
    backgroundColor: '#e0e7ff',
  },
  messageBubbleUser: {
    backgroundColor: '#dcfce7',
  },
  messageText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  loadingContainer: {
    padding: 16,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  suggestionsContainer: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  suggestionsList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  suggestionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#2563eb',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  input: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    maxHeight: 100,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  sendButtonText: {
    fontSize: 18,
    color: '#fff',
  },
});

