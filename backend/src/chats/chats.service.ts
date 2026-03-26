import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Chat } from './chat.entity';
import { ChatMember } from './chat-member.entity';
import { User } from '../users/user.entity';

@Injectable()
export class ChatsService {
  constructor(
    @InjectRepository(Chat)
    private chatsRepository: Repository<Chat>,
    @InjectRepository(ChatMember)
    private chatMembersRepository: Repository<ChatMember>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(chatData: Partial<Chat>, userId: string, userIds?: string[]): Promise<Chat> {
    const chat = this.chatsRepository.create(chatData);
    const savedChat = await this.chatsRepository.save(chat);

    // Add creator as member
    await this.chatMembersRepository.save({
      chatId: savedChat.id,
      userId,
      role: 'admin',
    });

    // Add other members if provided
    if (userIds) {
      for (const id of userIds) {
        if (id !== userId) {
          await this.chatMembersRepository.save({
            chatId: savedChat.id,
            userId: id,
            role: 'member',
          });
        }
      }
    }

    return this.findOne(savedChat.id);
  }

  async findAll(userId: string): Promise<Chat[]> {
    const chatMembers = await this.chatMembersRepository.find({
      where: { userId },
      relations: ['chat', 'chat.members', 'chat.members.user'],
    });
    return chatMembers.map((cm) => cm.chat);
  }

  async findOrCreateDirectChat(userId: string, otherUserId: string): Promise<Chat> {
    // Look for an existing direct chat that has both users as members
    const myMemberships = await this.chatMembersRepository.find({
      where: { userId },
      relations: ['chat', 'chat.members'],
    });

    for (const membership of myMemberships) {
      if (
        membership.chat?.type === 'direct' &&
        membership.chat.members?.some((m) => m.userId === otherUserId)
      ) {
        return this.findOne(membership.chat.id);
      }
    }

    // No existing chat — look up the other user's name for a readable chat name
    const otherUser = await this.usersRepository.findOne({ where: { id: otherUserId } });
    return this.create(
      { type: 'direct', name: otherUser?.name ?? 'Direct Message' },
      userId,
      [otherUserId],
    );
  }

  async findOne(id: string): Promise<Chat | null> {
    return this.chatsRepository.findOne({
      where: { id },
      relations: ['members', 'members.user'],
    });
  }
}







