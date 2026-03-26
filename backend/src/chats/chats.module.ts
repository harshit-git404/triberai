import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatsService } from './chats.service';
import { ChatsController } from './chats.controller';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { Chat } from './chat.entity';
import { ChatMember } from './chat-member.entity';
import { Message } from './message.entity';
import { Post } from './post.entity';
import { PostLike } from './post-like.entity';
import { MessagesService } from './messages.service';
import { ChatGateway } from './chat.gateway';
import { JwtModule } from '@nestjs/jwt';
import { User } from '../users/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Chat, ChatMember, Message, Post, PostLike, User]),
    JwtModule.register({
      secret: process.env.JWT_SECRET as string,
    }),
  ],
  controllers: [ChatsController, PostsController],
  providers: [ChatsService, MessagesService, ChatGateway, PostsService],
  exports: [ChatsService, MessagesService, PostsService, ChatGateway],
})
export class ChatsModule {}


