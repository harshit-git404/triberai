import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VisitsService } from './visits.service';
import { VisitsController } from './visits.controller';
import { Visit } from './visit.entity';
import { MapsModule } from '../maps/maps.module';
import { User } from '../users/user.entity';
import { UserLocationHistory } from '../users/user-location-history.entity';
import { Chat } from '../chats/chat.entity';
import { ChatMember } from '../chats/chat-member.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Visit, User, UserLocationHistory, Chat, ChatMember]),
    MapsModule,
  ],
  controllers: [VisitsController],
  providers: [VisitsService],
  exports: [VisitsService],
})
export class VisitsModule {}




