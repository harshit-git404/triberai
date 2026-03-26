/**
 * Shared AI chat state store.
 * Both the right sidebar AI widget and the full ChatScreen (ai-chat)
 * read/write to this store so messages are continuous across both surfaces.
 */

import { Message } from '../types';
import { sendMessageToGemini } from './geminiService';

type Listener = (messages: Message[], isTyping: boolean) => void;

const initialMessages: Message[] = [
  {
    id: 'ai-intro',
    senderId: 'ai',
    text: 'Hello! How can I help you manage your social life today?',
    timestamp: new Date().toISOString(),
    status: 'read',
  },
];

let messages: Message[] = [...initialMessages];
let isTyping = false;
let actionProposal: any | undefined;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((l) => l(messages, isTyping));
}

export const aiChatStore = {
  /** Subscribe to message/typing changes. Returns unsubscribe fn. */
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    listener(messages, isTyping); // emit current state immediately
    return () => listeners.delete(listener);
  },

  getMessages(): Message[] {
    return messages;
  },

  getIsTyping(): boolean {
    return isTyping;
  },

  getActionProposal(): any | undefined {
    return actionProposal;
  },

  getConversationId(): string | undefined {
    return undefined;
  },

  /** Add a user message and get the AI response. */
  async sendMessage(text: string, currentUserId: string): Promise<void> {
    const userMsg: Message = {
      id: Date.now().toString(),
      senderId: currentUserId,
      text,
      timestamp: new Date().toISOString(),
      status: 'sent',
    };
    messages = [...messages, userMsg];
    isTyping = true;
    notify();

    try {
      const response = await sendMessageToGemini(text);
      const aiMsg: Message = {
        id: Date.now().toString() + '-ai',
        senderId: 'ai',
        text: response.message,
        timestamp: new Date().toISOString(),
        status: 'read',
      };
      messages = [...messages, aiMsg];
      if (response.proposals?.length) {
        actionProposal = response.proposals[0];
      }
    } catch {
      const errMsg: Message = {
        id: Date.now().toString() + '-err',
        senderId: 'ai',
        text: 'Sorry, I had a problem. Please try again.',
        timestamp: new Date().toISOString(),
        status: 'read',
      };
      messages = [...messages, errMsg];
    } finally {
      isTyping = false;
      notify();
    }
  },

  async approveAction(): Promise<void> {
    actionProposal = undefined;
    notify();
  },

  async declineAction(): Promise<void> {
    actionProposal = undefined;
    const declineMsg: Message = {
      id: Date.now().toString() + '-decline',
      senderId: 'ai',
      text: "Okay, I won't perform that action. What would you like to do instead?",
      timestamp: new Date().toISOString(),
      status: 'read',
    };
    messages = [...messages, declineMsg];
    notify();
  },
};
