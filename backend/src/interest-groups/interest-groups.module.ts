import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InterestGroupsService } from './interest-groups.service';
import { InterestGroupsController } from './interest-groups.controller';
import { User } from '../users/user.entity';
import { Post } from '../chats/post.entity';
import { PostLike } from '../chats/post-like.entity';
import { UsersModule } from '../users/users.module';
import { ChatsModule } from '../chats/chats.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Post, PostLike]),
    forwardRef(() => UsersModule),
    forwardRef(() => ChatsModule),
  ],
  controllers: [InterestGroupsController],
  providers: [InterestGroupsService],
  exports: [InterestGroupsService],
})
export class InterestGroupsModule {}
