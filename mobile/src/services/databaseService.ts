import SQLite from 'react-native-sqlite-storage';

SQLite.DEBUG(__DEV__);
SQLite.enablePromise(true);

export interface Chat {
  id: string;
  name: string;
  type: 'direct' | 'group';
  lastMessage?: string;
  timestamp: string;
  avatar?: string;
  unread?: number;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  timestamp: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface Event {
  id: string;
  title: string;
  location: string;
  time: string;
  description?: string;
  category?: string;
  image?: string;
}

class DatabaseService {
  private db: SQLite.SQLiteDatabase | null = null;
  private isInitialized = false;

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      this.db = await SQLite.openDatabase({
        name: 'SocialAI.db',
        location: 'default',
      });
      await this.createTables();
      this.isInitialized = true;
      console.log('Database initialized');
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const queries = [
      `CREATE TABLE IF NOT EXISTS chats (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        lastMessage TEXT,
        timestamp TEXT NOT NULL,
        avatar TEXT,
        unread INTEGER DEFAULT 0
      )`,
      `CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        chatId TEXT NOT NULL,
        senderId TEXT NOT NULL,
        text TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        status TEXT,
        FOREIGN KEY (chatId) REFERENCES chats(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        location TEXT NOT NULL,
        time TEXT NOT NULL,
        description TEXT,
        category TEXT,
        image TEXT,
        updatedAt TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS sync_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        operation TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        data TEXT NOT NULL,
        retries INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL
      )`,
      // Indexes for better performance
      `CREATE INDEX IF NOT EXISTS idx_messages_chatId ON messages(chatId)`,
      `CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp)`,
      `CREATE INDEX IF NOT EXISTS idx_chats_timestamp ON chats(timestamp)`,
    ];

    for (const query of queries) {
      await this.db.executeSql(query);
    }
  }

  // Chat operations
  async saveChat(chat: Chat): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql(
      'INSERT OR REPLACE INTO chats (id, name, type, lastMessage, timestamp, avatar, unread) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        chat.id,
        chat.name,
        chat.type,
        chat.lastMessage || null,
        chat.timestamp,
        chat.avatar || null,
        chat.unread || 0,
      ],
    );
  }

  async getChats(): Promise<Chat[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [results] = await this.db.executeSql(
      'SELECT * FROM chats ORDER BY timestamp DESC',
    );
    const chats: Chat[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      chats.push(results.rows.item(i) as Chat);
    }
    return chats;
  }

  async getChat(chatId: string): Promise<Chat | null> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [results] = await this.db.executeSql('SELECT * FROM chats WHERE id = ?', [chatId]);
    if (results.rows.length > 0) {
      return results.rows.item(0) as Chat;
    }
    return null;
  }

  async deleteChat(chatId: string): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql('DELETE FROM chats WHERE id = ?', [chatId]);
  }

  // Message operations
  async saveMessage(message: Message): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql(
      'INSERT OR REPLACE INTO messages (id, chatId, senderId, text, timestamp, status) VALUES (?, ?, ?, ?, ?, ?)',
      [
        message.id,
        message.chatId,
        message.senderId,
        message.text,
        message.timestamp,
        message.status || 'sent',
      ],
    );
  }

  async getMessages(chatId: string, limit: number = 50): Promise<Message[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [results] = await this.db.executeSql(
      'SELECT * FROM messages WHERE chatId = ? ORDER BY timestamp DESC LIMIT ?',
      [chatId, limit],
    );
    const messages: Message[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      messages.push(results.rows.item(i) as Message);
    }
    return messages.reverse(); // Return in chronological order
  }

  async deleteMessages(chatId: string): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql('DELETE FROM messages WHERE chatId = ?', [chatId]);
  }

  // Event operations
  async saveEvent(event: Event): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql(
      'INSERT OR REPLACE INTO events (id, title, location, time, description, category, image, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        event.id,
        event.title,
        event.location,
        event.time,
        event.description || null,
        event.category || null,
        event.image || null,
        new Date().toISOString(),
      ],
    );
  }

  async getEvents(): Promise<Event[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [results] = await this.db.executeSql('SELECT * FROM events ORDER BY time DESC');
    const events: Event[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      events.push(results.rows.item(i) as Event);
    }
    return events;
  }

  async getEvent(eventId: string): Promise<Event | null> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [results] = await this.db.executeSql('SELECT * FROM events WHERE id = ?', [eventId]);
    if (results.rows.length > 0) {
      return results.rows.item(0) as Event;
    }
    return null;
  }

  // Sync queue operations
  async addToSyncQueue(operation: string, endpoint: string, data: any): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql(
      'INSERT INTO sync_queue (operation, endpoint, data, createdAt) VALUES (?, ?, ?, ?)',
      [operation, endpoint, JSON.stringify(data), new Date().toISOString()],
    );
  }

  async getSyncQueue(): Promise<any[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [results] = await this.db.executeSql(
      'SELECT * FROM sync_queue ORDER BY createdAt ASC LIMIT 100',
    );
    const items: any[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      const item = results.rows.item(i);
      items.push({
        ...item,
        data: JSON.parse(item.data),
      });
    }
    return items;
  }

  async removeFromSyncQueue(id: number): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql('DELETE FROM sync_queue WHERE id = ?', [id]);
  }

  async clearDatabase(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql('DELETE FROM chats');
    await this.db.executeSql('DELETE FROM messages');
    await this.db.executeSql('DELETE FROM events');
    await this.db.executeSql('DELETE FROM sync_queue');
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
      this.isInitialized = false;
    }
  }
}

export const databaseService = new DatabaseService();







