import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { User } from './user.entity';
import { Connection, ConnectionStatus } from './connection.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { haversineKm } from '../common/utils/haversine';
import { UserLocationHistory } from './user-location-history.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Connection)
    private connectionsRepository: Repository<Connection>,
    @InjectRepository(UserLocationHistory)
    private locationHistoryRepository: Repository<UserLocationHistory>,
    private notificationsService: NotificationsService,
  ) {}

  async create(userData: Partial<User>): Promise<User> {
    const user = this.usersRepository.create(userData);
    return this.usersRepository.save(user);
  }

  async findAll(filters?: { interest?: string, location?: string }): Promise<User[]> {
    if (filters && (filters.interest || filters.location)) {
        const query = this.usersRepository.createQueryBuilder('user');
        if (filters.interest) {
            // This assumes interests are stored in a way that can be queried.
            // For example, as a JSON column or a separate related entity.
            // This is a simplified example.
            query.where('user.interests ::jsonb ? :interest', { interest: filters.interest });
        }
        if (filters.location) {
            // This is highly dependent on how location is stored.
            // This is a simplified example.
            query.andWhere('user.location = :location', { location: filters.location });
        }
        return query.getMany();
    }
    return this.usersRepository.find();
  }

  async findOne(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findByVerificationToken(token: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { emailVerificationToken: token } });
  }

  async update(id: string, userData: Partial<User>): Promise<User> {
    await this.usersRepository.update(id, userData);
    return this.findOne(id);
  }

  async search(query: string): Promise<User[]> {
    return this.usersRepository.find({
      where: [
        { name: Like(`%${query}%`) },
        { email: Like(`%${query}%`) },
      ],
      take: 20,
    });
  }

  // ─── Connections ──────────────────────────────────────────────────────────

  async sendConnectionRequest(requesterId: string, addresseeId: string): Promise<Connection> {
    if (requesterId === addresseeId) {
      throw new ForbiddenException('Cannot connect with yourself');
    }
    // Check if a connection already exists in either direction
    const existing = await this.connectionsRepository.findOne({
      where: [
        { requesterId, addresseeId },
        { requesterId: addresseeId, addresseeId: requesterId },
      ],
    });
    if (existing) {
      throw new ConflictException('Connection already exists');
    }
    const connection = this.connectionsRepository.create({ requesterId, addresseeId, status: 'pending' });
    const saved = await this.connectionsRepository.save(connection);
    // Notify the addressee about the new request
    const requester = await this.usersRepository.findOne({ where: { id: requesterId } });
    await this.notificationsService.createNotification(addresseeId, 'connection_request', {
      connectionId: saved.id,
      requesterId,
      requesterName: requester?.name ?? 'Someone',
      requesterAvatar: requester?.avatar ?? null,
    });
    return saved;
  }

  async respondToConnection(
    connectionId: string,
    currentUserId: string,
    status: 'accepted' | 'declined',
  ): Promise<Connection> {
    const connection = await this.connectionsRepository.findOne({ where: { id: connectionId } });
    if (!connection) throw new NotFoundException('Connection request not found');
    if (connection.addresseeId !== currentUserId) throw new ForbiddenException('Not the addressee of this request');
    connection.status = status;
    const updated = await this.connectionsRepository.save(connection);
    if (status === 'accepted') {
      // Notify the original requester that their request was accepted
      const accepter = await this.usersRepository.findOne({ where: { id: currentUserId } });
      await this.notificationsService.createNotification(connection.requesterId, 'connection_accepted', {
        connectionId: updated.id,
        accepterId: currentUserId,
        accepterName: accepter?.name ?? 'Someone',
        accepterAvatar: accepter?.avatar ?? null,
      });
    }
    return updated;
  }

  async getConnections(userId: string): Promise<{ connection: Connection; user: User }[]> {
    const connections = await this.connectionsRepository.find({
      where: [
        { requesterId: userId, status: 'accepted' },
        { addresseeId: userId, status: 'accepted' },
      ],
    });
    const result: { connection: Connection; user: User }[] = [];
    for (const conn of connections) {
      const peerId = conn.requesterId === userId ? conn.addresseeId : conn.requesterId;
      const peer = await this.usersRepository.findOne({ where: { id: peerId } });
      if (peer) result.push({ connection: conn, user: peer });
    }
    return result;
  }

  async getPendingRequests(userId: string): Promise<Connection[]> {
    return this.connectionsRepository.find({
      where: { addresseeId: userId, status: 'pending' },
      relations: ['requester'],
    });
  }

  async removeConnection(connectionId: string, currentUserId: string): Promise<void> {
    const connection = await this.connectionsRepository.findOne({ where: { id: connectionId } });
    if (!connection) throw new NotFoundException('Connection not found');
    if (connection.requesterId !== currentUserId && connection.addresseeId !== currentUserId) {
      throw new ForbiddenException('Not part of this connection');
    }
    await this.connectionsRepository.delete(connectionId);
  }

  // ─── Location ──────────────────────────────────────────────────────────────

  /**
   * Update a user's live location.
   * Returns whether the move exceeded 1 km (significant location change).
   */
  async updateLocation(
    userId: string,
    latitude: number,
    longitude: number,
  ): Promise<{ locationChanged: boolean }> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    let locationChanged = true;
    if (user.latitude && user.longitude) {
      const dist = haversineKm(+user.latitude, +user.longitude, latitude, longitude);
      locationChanged = dist > 1;
    }

    await this.usersRepository.update(userId, {
      latitude,
      longitude,
      lastLocationAt: new Date(),
    });

    const historyEntry = this.locationHistoryRepository.create({
      userId,
      latitude,
      longitude,
      timestamp: new Date(),
    });
    await this.locationHistoryRepository.save(historyEntry);

    return { locationChanged };
  }

  async updateSubscriptionTier(
    userId: string,
    tier: 'free' | 'premium',
  ): Promise<User> {
    await this.usersRepository.update(userId, { subscriptionTier: tier });
    return this.findOne(userId);
  }

  async getConnectionStatus(
    currentUserId: string,
    otherUserId: string,
  ): Promise<{ status: ConnectionStatus | null; connectionId: string | null; isRequester: boolean }> {
    const conn = await this.connectionsRepository.findOne({
      where: [
        { requesterId: currentUserId, addresseeId: otherUserId },
        { requesterId: otherUserId, addresseeId: currentUserId },
      ],
    });
    if (!conn) return { status: null, connectionId: null, isRequester: false };
    return {
      status: conn.status,
      connectionId: conn.id,
      isRequester: conn.requesterId === currentUserId,
    };
  }
}



