import { Module } from '@nestjs/common';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env' });
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ChatsModule } from './chats/chats.module';
import { EventsModule } from './events/events.module';
import { VisitsModule } from './visits/visits.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AiModule } from './ai/ai.module';
import { HealthModule } from './health/health.module';
import { EmailModule } from './email/email.module';
import { MapsModule } from './maps/maps.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { InterestGroupsModule } from './interest-groups/interest-groups.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    // Rate limiting configuration
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,   // 1 second
        limit: 20,   // 20 requests per second burst
      },
      {
        name: 'medium',
        ttl: 60000,  // 1 minute
        limit: 600,  // 600 requests per minute
      },
    ]),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || '1234',
      database: process.env.DB_NAME || 'socialai',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      // In development: auto-sync schema. In production: run migrations explicitly.
      synchronize: process.env.NODE_ENV === 'development',
      // Migrations are run manually via `npm run migration:run` before deploying.
      migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
      migrationsTableName: 'typeorm_migrations',
      migrationsRun: false,
      logging: process.env.NODE_ENV === 'development',
      extra: {
        max: 20, // Maximum number of connections in pool
      },
    }),
    CloudinaryModule,
    EmailModule,
    MapsModule,
    AuthModule,
    UsersModule,
    ChatsModule,
    EventsModule,
    VisitsModule,
    NotificationsModule,
    InterestGroupsModule,
    ...(process.env.ENABLE_AI === 'true' ? [AiModule] : []),
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}

