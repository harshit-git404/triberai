import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { Platform } from 'react-native';

class NotificationService {
  private backgroundMessageHandler: ((message: any) => void) | null = null;

  async requestPermission(): Promise<boolean> {
    try {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('Notification permission granted');
      } else {
        console.log('Notification permission denied');
      }

      return enabled;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async getToken(): Promise<string | null> {
    try {
      const token = await messaging().getToken();
      console.log('FCM Token:', token);
      return token;
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return null;
    }
  }

  async deleteToken(): Promise<void> {
    try {
      await messaging().deleteToken();
    } catch (error) {
      console.error('Error deleting FCM token:', error);
    }
  }

  async createNotificationChannel(): Promise<string> {
    if (Platform.OS === 'android') {
      const channelId = await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
        importance: AndroidImportance.HIGH,
        sound: 'default',
      });
      return channelId;
    }
    return 'default';
  }

  async displayNotification(
    title: string,
    body: string,
    data?: any,
    imageUrl?: string,
  ): Promise<void> {
    const channelId = await this.createNotificationChannel();

    await notifee.displayNotification({
      title,
      body,
      data,
      android: {
        channelId,
        importance: AndroidImportance.HIGH,
        pressAction: {
          id: 'default',
        },
        ...(imageUrl && {
          largeIcon: imageUrl,
          style: {
            type: 1, // BigPictureStyle
            picture: imageUrl,
          },
        }),
      },
      ios: {
        sound: 'default',
        ...(imageUrl && {
          attachments: [
            {
              url: imageUrl,
            },
          ],
        }),
      },
    });
  }

  setupBackgroundHandler(handler: (message: any) => void): void {
    this.backgroundMessageHandler = handler;
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('Background message:', remoteMessage);
      if (handler) {
        handler(remoteMessage);
      }
    });
  }

  setupForegroundHandler(): void {
    messaging().onMessage(async (remoteMessage) => {
      console.log('Foreground message:', remoteMessage);
      await this.displayNotification(
        remoteMessage.notification?.title || '',
        remoteMessage.notification?.body || '',
        remoteMessage.data,
        remoteMessage.notification?.android?.imageUrl || remoteMessage.notification?.ios?.imageUrl,
      );
    });
  }

  onNotificationOpened(callback: (data: any) => void): () => void {
    const unsubscribe = messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log('Notification opened from background:', remoteMessage);
      if (remoteMessage.data) {
        callback(remoteMessage.data);
      }
    });

    // Check if app was opened from a notification
    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) {
          console.log('Notification opened from quit state:', remoteMessage);
          if (remoteMessage.data) {
            callback(remoteMessage.data);
          }
        }
      });

    return unsubscribe;
  }

  async cancelNotification(notificationId: string): Promise<void> {
    await notifee.cancelNotification(notificationId);
  }

  async cancelAllNotifications(): Promise<void> {
    await notifee.cancelAllNotifications();
  }
}

export const notificationService = new NotificationService();







