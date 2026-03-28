import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { socketService } from '../services/socketService';
import { databaseService } from '../services/databaseService';
import type { Message } from '../services/databaseService';

export const useChat = (chatId: string | null) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typing, setTyping] = useState<{ userId: string; isTyping: boolean } | null>(null);

  useEffect(() => {
    if (!chatId) return;

    loadMessages();
    setupSocketListeners();

    return () => {
      if (chatId) {
        socketService.leaveChat(chatId);
      }
    };
  }, [chatId]);

  const loadMessages = useCallback(async () => {
    if (!chatId) return;

    try {
      setLoading(true);
      setError(null);

      // Try to load from local database first
      const localMessages = await databaseService.getMessages(chatId);
      if (localMessages.length > 0) {
        setMessages(localMessages);
      }

      // Then fetch from API
      const apiMessages = await apiService.getMessages(chatId);
      setMessages(apiMessages);

      // Save to local database
      for (const message of apiMessages) {
        await databaseService.saveMessage(message);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load messages');
      // Fallback to local messages if API fails
      const localMessages = await databaseService.getMessages(chatId);
      setMessages(localMessages);
    } finally {
      setLoading(false);
    }
  }, [chatId]);

  const setupSocketListeners = useCallback(() => {
    if (!chatId) return;

    socketService.joinChat(chatId);

    const unsubscribeMessage = socketService.onMessage((message) => {
      if (message.chatId === chatId) {
        setMessages((prev) => [...prev, message]);
        databaseService.saveMessage(message);
      }
    });

    const unsubscribeTyping = socketService.onTyping((data) => {
      if (data.chatId === chatId) {
        setTyping(data);
        // Clear typing indicator after 3 seconds
        setTimeout(() => {
          setTyping(null);
        }, 3000);
      }
    });

    return () => {
      unsubscribeMessage();
      unsubscribeTyping();
    };
  }, [chatId]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!chatId || !text.trim()) return;

      try {
        // Optimistically add message
        const tempMessage: Message = {
          id: `temp-${Date.now()}`,
          chatId,
          senderId: 'me', // This should come from auth context
          text,
          timestamp: new Date().toISOString(),
          status: 'sent',
        };

        setMessages((prev) => [...prev, tempMessage]);
        await databaseService.saveMessage(tempMessage);

        // Send via socket (real-time)
        socketService.sendMessage(chatId, text);

        // Also send via API (for persistence)
        try {
          const message = await apiService.sendMessage(chatId, text);
          setMessages((prev) =>
            prev.map((m) => (m.id === tempMessage.id ? message : m)),
          );
          await databaseService.saveMessage(message);
        } catch (err) {
          // If API fails, add to sync queue
          await databaseService.addToSyncQueue('POST', `/chats/${chatId}/messages`, {
            text,
          });
        }
      } catch (err: any) {
        setError(err.message || 'Failed to send message');
        throw err;
      }
    },
    [chatId],
  );

  const markAsRead = useCallback(async () => {
    if (!chatId) return;

    try {
      await apiService.markAsRead(chatId);
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  }, [chatId]);

  const emitTyping = useCallback(
    (isTyping: boolean) => {
      if (chatId) {
        socketService.emitTyping(chatId, isTyping);
      }
    },
    [chatId],
  );

  return {
    messages,
    loading,
    error,
    typing,
    sendMessage,
    markAsRead,
    emitTyping,
    refresh: loadMessages,
  };
};







