import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { v4 as uuidv4 } from 'uuid';
import { AiActionProposalDto } from './dto/ai.dto';
import { EventsService } from '../events/events.service';
import { UsersService } from '../users/users.service';

type ConversationHistory = {
  history: any[];
  lastUpdated: Date;
};

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private genAI: GoogleGenerativeAI;
  private conversationHistory: Map<string, ConversationHistory> = new Map();

  private tools = {
    create_event: {
      name: 'create_event',
      description:
        'Creates a new event. Requires a title, and can optionally include a description, date, and location.',
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          title: { type: SchemaType.STRING, description: 'The title of the event.' },
          description: { type: SchemaType.STRING, description: 'A description of the event.' },
          date: { type: SchemaType.STRING, description: 'The date of the event in ISO format.' },
          location: { type: SchemaType.STRING, description: 'The location of the event.' },
        },
        required: ['title'],
      },
    },
    update_event_details: {
      name: 'update_event_details',
      description:
        'Updates the details of an existing event, such as description, date, or location.',
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          eventId: { type: SchemaType.STRING, description: 'The ID of the event to update.' },
          description: { type: SchemaType.STRING, description: 'The new description for the event.' },
          date: { type: SchemaType.STRING, description: 'The new date for the event in ISO format.' },
          location: { type: SchemaType.STRING, description: 'The new location for the event.' },
        },
        required: ['eventId'],
      },
    },
    find_users: {
      name: 'find_users',
      description: 'Finds users based on criteria like interests or location.',
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          interest: { type: SchemaType.STRING, description: 'An interest to search for.' },
          location: { type: SchemaType.STRING, description: 'A location to search within.' },
        },
      },
    },
    find_events: {
      name: 'find_events',
      description: 'Finds events based on criteria like category, start time, or end time.',
      parameters: {
        type: SchemaType.OBJECT,
        properties: {
          category: { type: SchemaType.STRING, description: 'A category to search for.' },
          startTime: { type: SchemaType.STRING, description: 'The start time to search for in ISO format.' },
          endTime: { type: SchemaType.STRING, description: 'The end time to search for in ISO format.' },
        },
      },
    },
  };

  constructor(
    private readonly eventsService: EventsService,
    private readonly usersService: UsersService,
  ) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    setInterval(() => this.cleanupOldConversations(), 60 * 60 * 1000);
  }

  async converse(userId: string, userMessage: string, conversationId?: string) {
    const convId = conversationId || uuidv4();
    const conversation = this.getConversation(convId);

    conversation.history.push({ role: 'user', parts: [{ text: userMessage }] });

    const model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction:
        'You are a helpful assistant for the SocialAI app. You can help users create events, find people, and manage their social life. When you need to perform an action, use the available tools.',
      tools: [
        {
          functionDeclarations: [
            this.tools.create_event,
            this.tools.update_event_details,
            this.tools.find_users,
            this.tools.find_events,
          ],
        },
      ],
    });

    const chat = model.startChat({ history: conversation.history });
    const result = await chat.sendMessage(userMessage as any);
    const response: any = result.response;

    conversation.history.push(response.candidates[0].content);
    this.conversationHistory.set(convId, conversation);

    const parts: any[] = response.candidates[0].content.parts || [];
    const functionCalls = parts.filter((p) => p.functionCall).map((p) => p.functionCall);

    if (functionCalls && functionCalls.length > 0) {
      const call = functionCalls[0];
      const actionProposal: AiActionProposalDto = {
        toolName: call.name,
        toolArgs: call.args || {},
        explanation:
          `I would like to perform the following action: ${call.name}. Is that okay?`,
      };
      return { message: 'I can help with that.', actionProposal, conversationId: convId };
    }

    const text = parts.find((p) => p.text)?.text || 'Okay.';
    return { message: text, conversationId: convId };
  }

  async executeAction(userId: string, conversationId: string, action: AiActionProposalDto) {
    this.logger.log(`Executing action for user ${userId}: ${action.toolName}`);
    let actionResult: any;
    try {
      switch (action.toolName) {
        case this.tools.create_event.name:
          actionResult = await this.eventsService.create(
            { id: userId },
            { ...(action.toolArgs as any), hostId: userId },
          );
          break;
        case this.tools.update_event_details.name:
          actionResult = await this.eventsService.update(
            (action.toolArgs as any).eventId,
            action.toolArgs as any,
            userId,
          );
          break;
        case this.tools.find_users.name:
          actionResult = await this.usersService.findAll(action.toolArgs as any);
          break;
        case this.tools.find_events.name:
          actionResult = await this.eventsService.findAll(action.toolArgs as any);
          break;
        default:
          this.logger.warn(`Unknown tool name: ${action.toolName}`);
          actionResult = { error: 'Unknown tool' };
      }
    } catch (error: any) {
      this.logger.error(`Error executing action ${action.toolName}`, error?.stack);
      actionResult = { error: 'Action failed', details: error?.message };
    }

    const conversation = this.getConversation(conversationId);
    conversation.history.push({
      role: 'model',
      parts: [{ functionCall: { name: action.toolName, args: action.toolArgs } }],
    });
    conversation.history.push({
      role: 'function',
      parts: [
        {
          functionResponse: {
            name: action.toolName,
            response: { content: JSON.stringify(actionResult) },
          },
        },
      ],
    });

    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const chat = model.startChat({ history: conversation.history });
    const result = await chat.sendMessage('Tool execution finished, respond to the user.' as any);

    conversation.history.push((result as any).response.candidates[0].content);
    this.conversationHistory.set(conversationId, conversation);

    const textPart = (result as any).response.candidates[0].content.parts.find((p: any) => p.text);
    const message = textPart ? textPart.text : "I've completed the action.";
    return { message, result: actionResult, conversationId };
  }

  async declineAction(userId: string, conversationId: string) {
    this.logger.log(`User ${userId} declined action for conversation ${conversationId}`);
    const conversation = this.getConversation(conversationId);
    conversation.history.push({ role: 'user', parts: [{ text: 'User declined the action.' }] });
    this.conversationHistory.set(conversationId, conversation);
    return {
      message: 'Okay, I will not perform that action. What would you like to do instead?',
      conversationId,
    };
  }

  private getConversation(conversationId: string): ConversationHistory {
    let conversation = this.conversationHistory.get(conversationId);
    if (!conversation) {
      conversation = { history: [], lastUpdated: new Date() };
    }
    conversation.lastUpdated = new Date();
    this.conversationHistory.set(conversationId, conversation);
    return conversation;
  }

  private cleanupOldConversations() {
    const now = new Date();
    const oneHour = 60 * 60 * 1000;
    this.conversationHistory.forEach((value, key) => {
      if (now.getTime() - value.lastUpdated.getTime() > oneHour) {
        this.conversationHistory.delete(key);
        this.logger.log(`Cleaned up old conversation: ${key}`);
      }
    });
  }
}
