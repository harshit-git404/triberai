import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './notification.entity';
import { ChatGateway } from '../chats/chat.gateway';
import * as admin from 'firebase-admin';

@Injectable()
export class NotificationsService {
  private firebaseApp: admin.app.App;
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
    private chatGateway: ChatGateway,
  ) {
    if (process.env.FIREBASE_PROJECT_ID) {
      if (!admin.apps.length) {
        this.firebaseApp = admin.initializeApp({
          credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          }),
        });
        this.logger.log('Firebase Admin initialized successfully.');
      } else {
        this.firebaseApp = admin.app();
      }
    } else {
      this.logger.warn('Firebase is not configured. Push notifications will be disabled.');
    }
  }

  // ─── In-App Notifications ─────────────────────────────────────────────────

  async createNotification(
    userId: string,
    type: NotificationType,
    data: Record<string, any>,
  ): Promise<Notification> {
    const notif = this.notificationsRepository.create({ userId, type, data, isRead: false });
    const saved = await this.notificationsRepository.save(notif);
    // Push real-time via socket to the user's personal room
    this.chatGateway.emitToUser(userId, 'new-notification', saved);
    return saved;
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return this.notificationsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationsRepository.count({
      where: { userId, isRead: false },
    });
  }

  async markRead(id: string, userId: string): Promise<void> {
    await this.notificationsRepository.update({ id, userId }, { isRead: true });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.notificationsRepository.update({ userId, isRead: false }, { isRead: true });
  }

  // ─── Firebase Push Notifications ─────────────────────────────────────────

  async sendNotification(
    deviceToken: string,
    title: string,
    body: string,
    data?: any,
  ): Promise<string | null> {
    if (!this.firebaseApp) {
      this.logger.warn(`Firebase not initialized. Cannot send push to token: ${deviceToken}`);
      return null;
    }
    const message = {
      notification: { title, body },
      data: data ? this.stringifyData(data) : undefined,
      token: deviceToken,
    };
    try {
      return await admin.messaging().send(message);
    } catch (error) {
      this.logger.error('Error sending push notification:', error);
      throw error;
    }
  }

  async sendToMultipleDevices(
    deviceTokens: string[],
    title: string,
    body: string,
    data?: any,
  ): Promise<any | null> {
    if (!this.firebaseApp) {
      this.logger.warn('Firebase not initialized. Cannot send push to multiple devices.');
      return null;
    }
    const message = {
      notification: { title, body },
      data: data ? this.stringifyData(data) : undefined,
      tokens: deviceTokens,
    };
    try {
      return await admin.messaging().sendEachForMulticast(message);
    } catch (error) {
      this.logger.error('Error sending push notifications:', error);
      throw error;
    }
  }

  private stringifyData(data: any): Record<string, string> {
    const result: Record<string, string> = {};
    for (const key in data) {
      result[key] = typeof data[key] === 'string' ? data[key] : JSON.stringify(data[key]);
    }
    return result;
  }
}
