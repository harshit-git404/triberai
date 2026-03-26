import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { EventsModule } from '../events/events.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    // Import modules that the AI service will interact with
    EventsModule,
    UsersModule,
  ],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}







