import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { MessagesService } from './messages.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private jwtService: JwtService,
    private messagesService: MessagesService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token;
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      client.data.userId = payload.sub;
      // Join a personal room so we can push user-specific events (e.g. notifications)
      client.join(`user:${payload.sub}`);
      console.log(`Client connected: ${client.data.userId}`);
    } catch (error) {
      console.error('Connection error:', error);
      // Tell the client why it's being disconnected so it can refresh its token
      if (error?.name === 'TokenExpiredError') {
        client.emit('auth:error', { code: 'TOKEN_EXPIRED' });
      }
      client.disconnect();
    }
  }

  /** Emit an event to all sockets currently connected for a given userId */
  emitToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.data.userId}`);
  }

  @SubscribeMessage('join-chat')
  handleJoinChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { chatId: string } | string,
  ) {
    const chatId = typeof payload === 'string' ? payload : payload?.chatId;
    if (!chatId) return;
    client.join(`chat:${chatId}`);
    console.log(`User ${client.data.userId} joined chat ${chatId}`);
  }

  @SubscribeMessage('leave-chat')
  handleLeaveChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { chatId: string } | string,
  ) {
    const chatId = typeof payload === 'string' ? payload : payload?.chatId;
    if (!chatId) return;
    client.leave(`chat:${chatId}`);
    console.log(`User ${client.data.userId} left chat ${chatId}`);
  }

  @SubscribeMessage('send-message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { chatId: string; text: string },
  ) {
    try {
      // Save message to database
      const message = await this.messagesService.create({
        chatId: payload.chatId,
        senderId: client.data.userId,
        text: payload.text,
      });

      // Broadcast to all clients in the chat room
      this.server.to(`chat:${payload.chatId}`).emit('new-message', message);
    } catch (error) {
      console.error('Error sending message:', error);
      client.emit('error', { message: 'Failed to send message' });
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { chatId: string; isTyping: boolean },
  ) {
    client.to(`chat:${payload.chatId}`).emit('user-typing', {
      userId: client.data.userId,
      chatId: payload.chatId,
      isTyping: payload.isTyping,
    });
  }
}







