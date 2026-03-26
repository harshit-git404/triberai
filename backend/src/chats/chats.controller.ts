import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  Put,
} from '@nestjs/common';
import { ChatsService } from './chats.service';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('chats')
@UseGuards(JwtAuthGuard)
export class ChatsController {
  constructor(
    private chatsService: ChatsService,
    private messagesService: MessagesService,
  ) {}

  @Get()
  async getChats(@Request() req) {
    return this.chatsService.findAll(req.user.id);
  }

  @Post('direct')
  async getOrCreateDirectChat(@Body() body: { userId: string }, @Request() req) {
    return this.chatsService.findOrCreateDirectChat(req.user.id, body.userId);
  }

  @Get(':id')
  async getChat(@Param('id') id: string) {
    return this.chatsService.findOne(id);
  }

  @Post()
  async createChat(@Body() chatData: any, @Request() req) {
    return this.chatsService.create(
      chatData,
      req.user.id,
      chatData.userIds,
    );
  }

  @Get(':id/messages')
  async getMessages(@Param('id') id: string) {
    return this.messagesService.findByChatId(id);
  }

  @Post(':id/messages')
  async sendMessage(
    @Param('id') chatId: string,
    @Body() body: { text: string },
    @Request() req,
  ) {
    return this.messagesService.create({
      chatId,
      senderId: req.user.id,
      text: body.text,
    });
  }

  @Put(':id/read')
  async markAsRead(@Param('id') id: string) {
    // TODO: Implement read receipts
    return { success: true };
  }
}







