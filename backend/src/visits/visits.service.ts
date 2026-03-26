import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, MoreThanOrEqual } from 'typeorm';
import { Visit } from './visit.entity';
import { MapsService } from '../maps/maps.service';
import { haversineKm } from '../common/utils/haversine';
import { UserLocationHistory } from '../users/user-location-history.entity';
import { User } from '../users/user.entity';
import { Chat } from '../chats/chat.entity';
import { ChatMember } from '../chats/chat-member.entity';
import { randomUUID } from 'crypto';

@Injectable()
export class VisitsService {
  private readonly logger = new Logger(VisitsService.name);

  constructor(
    @InjectRepository(Visit)
    private visitsRepository: Repository<Visit>,
    @InjectRepository(UserLocationHistory)
    private locationHistoryRepository: Repository<UserLocationHistory>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Chat)
    private chatsRepository: Repository<Chat>,
    @InjectRepository(ChatMember)
    private chatMembersRepository: Repository<ChatMember>,
    private mapsService: MapsService,
  ) {}

  async checkIn(visitData: Partial<Visit>): Promise<Visit> {
    if (!visitData.userId) {
      throw new BadRequestException('userId is required');
    }

    const now = new Date();
    const checkInTime = visitData.checkInTime ? new Date(visitData.checkInTime) : now;
    if (checkInTime.getTime() > now.getTime()) {
      throw new BadRequestException('checkInTime cannot be in the future');
    }

    const existingActive = await this.visitsRepository.findOne({
      where: { userId: visitData.userId, checkOutTime: null },
      order: { checkInTime: 'DESC' },
    });
    if (existingActive?.latitude && existingActive?.longitude && visitData.latitude && visitData.longitude) {
      const distKm = haversineKm(
        +existingActive.latitude,
        +existingActive.longitude,
        +visitData.latitude,
        +visitData.longitude,
      );
      if (distKm <= 0.05) {
        return existingActive;
      }
    }

    visitData.checkInTime = checkInTime;

    // If placeId is provided, get place details
    if (visitData.placeId && !visitData.latitude) {
      try {
        const placeDetails = await this.mapsService.getPlaceDetails(visitData.placeId);
        visitData.latitude = placeDetails.location.lat;
        visitData.longitude = placeDetails.location.lng;
        visitData.formattedAddress = placeDetails.formattedAddress;
        visitData.placeTypes = placeDetails.types;
        if (!visitData.placeName) {
          visitData.placeName = placeDetails.name;
        }
        if (!visitData.category && placeDetails.types) {
          // Use first type as category
          visitData.category = placeDetails.types[0];
        }
      } catch (error) {
        this.logger.warn(`Failed to get place details for ${visitData.placeId}:`, error);
      }
    }

    // If address is provided but no coordinates, geocode it
    if (visitData.placeName && !visitData.latitude && !visitData.placeId) {
      // Check if placeName looks like an address
      const addressIndicators = /^\d+|\bstreet\b|\bavenue\b|\broad\b|\blane\b|\bdrive\b/i;
      if (addressIndicators.test(visitData.placeName)) {
        try {
          const geocodeResult = await this.mapsService.geocodeAddress(visitData.placeName);
          if (geocodeResult) {
            visitData.latitude = geocodeResult.lat;
            visitData.longitude = geocodeResult.lng;
            visitData.formattedAddress = geocodeResult.formattedAddress;
            if (geocodeResult.placeId) {
              visitData.placeId = geocodeResult.placeId;
            }
          }
        } catch (error) {
          this.logger.warn(`Failed to geocode address ${visitData.placeName}:`, error);
        }
      }
    }

    // If coordinates are provided but no address, reverse geocode (best-effort)
    if (visitData.latitude && visitData.longitude && !visitData.formattedAddress) {
      try {
        const reverseGeocodeResult = await this.mapsService.reverseGeocode(
          visitData.latitude,
          visitData.longitude,
        );
        if (reverseGeocodeResult) {
          visitData.formattedAddress = reverseGeocodeResult.formattedAddress;
          if (!visitData.placeName && reverseGeocodeResult.formattedAddress) {
            visitData.placeName = reverseGeocodeResult.formattedAddress;
          }
          if (reverseGeocodeResult.placeId) {
            visitData.placeId = reverseGeocodeResult.placeId;
          }
        }
      } catch (error) {
        this.logger.warn('Failed to reverse geocode coordinates:', error);
      }
    }

    if (visitData.latitude == null || visitData.longitude == null) {
      throw new BadRequestException('latitude and longitude are required');
    }

    const skipVerification = (visitData as any).skipVerification === true;
    if (!skipVerification) {
      const verified = await this.verifyDwell(
        visitData.userId,
        +visitData.latitude,
        +visitData.longitude,
        checkInTime,
      );
      if (!verified) {
        throw new BadRequestException('Visit not verified: insufficient dwell time');
      }
    }

    if (!visitData.placeId) {
      visitData.placeId = randomUUID();
    }

    if (!visitData.placeName) {
      visitData.placeName = visitData.formattedAddress || 'Visited Place';
    }

    const visit = this.visitsRepository.create(visitData);
    return this.visitsRepository.save(visit);
  }

  async checkOut(visitId: string): Promise<Visit> {
    const visit = await this.visitsRepository.findOne({ where: { id: visitId } });
    if (!visit) {
      throw new NotFoundException('Visit not found');
    }
    visit.checkOutTime = new Date();
    return this.visitsRepository.save(visit);
  }

  async getRecentVisits(userId: string): Promise<Visit[]> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return this.visitsRepository.find({
      where: { userId, checkInTime: MoreThanOrEqual(since) },
      order: { checkInTime: 'DESC' },
    });
  }

  async getNearbyPeople(placeId: string, userId: string): Promise<
    {
      id: string;
      name: string;
      avatar: string | null;
      bio: string | null;
      profession: string | null;
      distanceMeters: number;
    }[]
  > {
    const visit = await this.visitsRepository.findOne({
      where: [{ id: placeId }, { placeId }],
    });

    if (!visit) {
      throw new NotFoundException('Visit not found');
    }

    if (!visit.latitude || !visit.longitude) {
      throw new BadRequestException('Visit has no coordinates');
    }

    const maxDistanceMeters = 100;
    const closestByUser = new Map<string, number>();

    // ── Primary source: currently active visits within 100 m ─────────────
    // This covers the common case where two users are at the same spot right
    // now but haven't yet accumulated location-history entries.
    const activeVisits = await this.visitsRepository.find({
      where: { checkOutTime: null },
    });
    for (const v of activeVisits) {
      if (v.userId === userId) continue;
      if (!v.latitude || !v.longitude) continue;
      const distanceMeters =
        haversineKm(+visit.latitude, +visit.longitude, +v.latitude, +v.longitude) * 1000;
      if (distanceMeters > maxDistanceMeters) continue;
      const existing = closestByUser.get(v.userId);
      if (existing === undefined || distanceMeters < existing) {
        closestByUser.set(v.userId, distanceMeters);
      }
    }

    // ── Secondary source: location history during the visit window ────────
    const windowStart = visit.checkInTime;
    const windowEnd = visit.checkOutTime ?? new Date();

    const history = await this.locationHistoryRepository.find({
      where: { timestamp: Between(windowStart, windowEnd) },
      order: { timestamp: 'ASC' },
    });

    for (const point of history) {
      if (point.userId === userId) continue;
      const distanceMeters =
        haversineKm(
          +visit.latitude,
          +visit.longitude,
          +point.latitude,
          +point.longitude,
        ) * 1000;
      if (distanceMeters > maxDistanceMeters) continue;
      const existing = closestByUser.get(point.userId);
      if (existing === undefined || distanceMeters < existing) {
        closestByUser.set(point.userId, distanceMeters);
      }
    }

    if (closestByUser.size === 0) return [];

    const sorted = [...closestByUser.entries()]
      .sort((a, b) => a[1] - b[1])
      .slice(0, 10);

    const userIds = sorted.map(([id]) => id);
    const users = await this.usersRepository.find({ where: { id: In(userIds) } });
    const usersById = new Map(users.map((user) => [user.id, user]));

    return sorted
      .map(([id, distanceMeters]) => {
        const user = usersById.get(id);
        if (!user) return null;
        return {
          id: user.id,
          name: user.name,
          avatar: user.avatar ?? null,
          bio: user.bio ?? null,
          profession: user.profession ?? null,
          distanceMeters: Math.round(distanceMeters),
        };
      })
      .filter((item): item is NonNullable<typeof item> => !!item);
  }

  async findNearby(
    latitude: number,
    longitude: number,
    radiusKm: number = 1,
  ): Promise<Visit[]> {
    // Get active visits (not checked out)
    const visits = await this.visitsRepository.find({
      where: { checkOutTime: null },
      relations: ['user'],
    });

    // Filter by distance
    return visits.filter((visit) => {
      if (!visit.latitude || !visit.longitude) return false;
      const distance = haversineKm(
        latitude,
        longitude,
        parseFloat(visit.latitude.toString()),
        parseFloat(visit.longitude.toString()),
      );
      return distance <= radiusKm;
    });
  }

  async getAttendees(visitId: string): Promise<Visit[]> {
    const visit = await this.visitsRepository.findOne({
      where: { id: visitId },
      relations: ['user'],
    });

    if (!visit) {
      return [];
    }

    // Find all active visits at the same location
    return this.visitsRepository.find({
      where: {
        placeName: visit.placeName,
        checkOutTime: null,
      },
      relations: ['user'],
    });
  }

  private async verifyDwell(
    userId: string,
    latitude: number,
    longitude: number,
    checkInTime: Date,
  ): Promise<boolean> {
    const now = new Date();
    const minDurationMs = 30 * 60 * 1000;
    const dwellRadiusMeters = 50;

    const history = await this.locationHistoryRepository.find({
      where: {
        userId,
        timestamp: Between(checkInTime, now),
      },
      order: { timestamp: 'ASC' },
    });

    if (history.length < 2) return false;

    const inRadius = history.filter((point) => {
      const distanceMeters =
        haversineKm(latitude, longitude, +point.latitude, +point.longitude) * 1000;
      return distanceMeters <= dwellRadiusMeters;
    });

    if (inRadius.length < 2) return false;

    const start = inRadius[0].timestamp.getTime();
    const end = inRadius[inRadius.length - 1].timestamp.getTime();
    return end - start >= minDurationMs;
  }

  /**
   * Find or create a group chat for a visit.
   * All users currently active within 100m are added as members.
   * If any nearby visit already has a group, that group is reused so all
   * users at the same location always end up in the same chat.
   * Returns the chat with its current member list.
   */
  async ensureVisitGroup(
    visitId: string,
    requestingUserId: string,
  ): Promise<{ chat: Chat; memberCount: number; members: any[] }> {
    const visit = await this.visitsRepository.findOne({ where: { id: visitId } });
    if (!visit) throw new NotFoundException('Visit not found');

    // ── Find all currently active visits within 100m ──────────────────────
    const radiusKm = 0.1;
    const activeVisits = await this.visitsRepository.find({
      where: { checkOutTime: null },
    });

    const nearbyVisits: Visit[] = [visit];
    const nearbyUserIds = new Set<string>();
    nearbyUserIds.add(requestingUserId);

    if (visit.latitude && visit.longitude) {
      for (const v of activeVisits) {
        if (v.id === visit.id) continue;
        if (!v.latitude || !v.longitude) continue;
        const distKm = haversineKm(+visit.latitude, +visit.longitude, +v.latitude, +v.longitude);
        if (distKm <= radiusKm) {
          nearbyVisits.push(v);
          nearbyUserIds.add(v.userId);
        }
      }
    }

    let chat: Chat;

    // ── Pick an existing group from any nearby visit (prefer the current one) ─
    // This prevents two users at the same spot from each creating their own group.
    let existingGroupId: string | null = visit.visitGroupId ?? null;
    if (!existingGroupId) {
      for (const v of nearbyVisits) {
        if (v.visitGroupId) { existingGroupId = v.visitGroupId; break; }
      }
    }

    if (existingGroupId) {
      const existing = await this.chatsRepository.findOne({
        where: { id: existingGroupId },
        relations: ['members', 'members.user'],
      });
      if (existing) {
        chat = existing;
      } else {
        chat = await this.createVisitChat(visit, requestingUserId);
        existingGroupId = chat.id;
      }
    } else {
      chat = await this.createVisitChat(visit, requestingUserId);
      existingGroupId = chat.id;
    }

    // ── Stamp the canonical group id onto every nearby visit ──────────────
    const visitsToUpdate = nearbyVisits.filter((v) => v.visitGroupId !== existingGroupId);
    if (visitsToUpdate.length > 0) {
      await this.visitsRepository.update(
        visitsToUpdate.map((v) => v.id),
        { visitGroupId: existingGroupId! },
      );
    }

    // ── Add any new nearby users not yet in the group ─────────────────────
    const existingMemberIds = new Set(
      (chat.members ?? []).map((m: ChatMember) => m.userId),
    );
    for (const uid of nearbyUserIds) {
      if (!existingMemberIds.has(uid)) {
        await this.chatMembersRepository.save({
          chatId: chat.id,
          userId: uid,
          role: uid === requestingUserId ? 'admin' : 'member',
        });
      }
    }

    // ── Reload with fresh members ──────────────────────────────────────────
    const updated = await this.chatsRepository.findOne({
      where: { id: chat.id },
      relations: ['members', 'members.user'],
    });

    const members = (updated?.members ?? []).map((m: ChatMember) => ({
      id: m.user?.id,
      name: m.user?.name,
      avatar: m.user?.avatar ?? null,
      role: m.role,
    }));

    return { chat: updated!, memberCount: members.length, members };
  }

  private async createVisitChat(visit: Visit, creatorId: string): Promise<Chat> {
    const groupName = `📍 ${visit.placeName}`;
    const chat = this.chatsRepository.create({
      name: groupName,
      type: 'group',
      description: `Auto-created group for people at ${visit.placeName}`,
    });
    const saved = await this.chatsRepository.save(chat);
    await this.chatMembersRepository.save({
      chatId: saved.id,
      userId: creatorId,
      role: 'admin',
    });
    return this.chatsRepository.findOne({
      where: { id: saved.id },
      relations: ['members', 'members.user'],
    }) as Promise<Chat>;
  }
}




