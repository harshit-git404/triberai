import { apiService } from './api';

export interface AIConverseResponse {
  message: string;
  conversationId: string;
  actionProposal?: {
    toolName: string;
    toolArgs: Record<string, any>;
    explanation: string;
  };
}

export interface AIResponse {
  intent: string;
  message: string;
  clarification_question?: string;
  proposals?: any[];
  suggested_actions?: string[];
}

export const aiService = {
  /**
   * Send a message to the AI agent.
   * Maps to backend: POST /api/ai/converse
   */
  async sendMessage(message: string, conversationId?: string): Promise<AIConverseResponse> {
    const { data } = await apiService.axiosInstance.post('/ai/converse', {
      message,
      conversationId,
    });
    return data;
  },

  /**
   * Approve and execute an AI-proposed action.
   * Maps to backend: POST /api/ai/execute-action
   */
  async executeAction(
    action: AIConverseResponse['actionProposal'],
    conversationId: string,
  ): Promise<{ message: string; result: any }> {
    const { data } = await apiService.axiosInstance.post('/ai/execute-action', {
      action,
      conversationId,
    });
    return data;
  },

  /**
   * Decline an AI-proposed action.
   * Maps to backend: POST /api/ai/decline-action
   */
  async declineAction(conversationId: string): Promise<void> {
    await apiService.axiosInstance.post('/ai/decline-action', { conversationId });
  },
};







