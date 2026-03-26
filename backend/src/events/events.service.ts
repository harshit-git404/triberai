import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Event } from './event.entity';
import { EventAttendee } from './event-attendee.entity';
import { MapsService } from '../maps/maps.service';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @InjectRepository(Event)
    private eventsRepository: Repository<Event>,
    @InjectRepository(EventAttendee)
    private eventAttendeesRepository: Repository<EventAttendee>,
    private mapsService: MapsService,
  ) {}

  async create(user: { id: string }, eventData: Partial<Event>): Promise<Event> {
    const eventWithHost = { ...eventData, hostId: user.id };
    // If placeId is provided, get place details
    if (eventWithHost.placeId && !eventWithHost.latitude) {
      try {
        const placeDetails = await this.mapsService.getPlaceDetails(eventWithHost.placeId);
        eventWithHost.latitude = placeDetails.location.lat;
        eventWithHost.longitude = placeDetails.location.lng;
        eventWithHost.formattedAddress = placeDetails.formattedAddress;
        eventWithHost.placeTypes = placeDetails.types;
        if (!eventWithHost.locationName) {
          eventWithHost.locationName = placeDetails.name;
        }
      } catch (error) {
        this.logger.warn(`Failed to get place details for ${eventWithHost.placeId}:`, error);
      }
    }

    // If address is provided but no coordinates, geocode it
    if (eventWithHost.locationName && !eventWithHost.latitude && !eventWithHost.placeId) {
      // Check if locationName looks like an address (contains common address indicators)
      const addressIndicators = /^\d+|\bstreet\b|\bavenue\b|\broad\b|\blane\b|\bdrive\b/i;
      if (addressIndicators.test(eventWithHost.locationName)) {
        try {
          const geocodeResult = await this.mapsService.geocodeAddress(eventWithHost.locationName);
          eventWithHost.latitude = geocodeResult.lat;
          eventWithHost.longitude = geocodeResult.lng;
          eventWithHost.formattedAddress = geocodeResult.formattedAddress;
          if (geocodeResult.placeId) {
            eventWithHost.placeId = geocodeResult.placeId;
          }
        } catch (error) {
          this.logger.warn(`Failed to geocode address ${eventWithHost.locationName}:`, error);
        }
      }
    }

    const event = this.eventsRepository.create(eventWithHost);
    return this.eventsRepository.save(event);
  }

  async findAll(filters?: {
    hostId?: string;
    category?: string;
    startTime?: Date;
  }): Promise<Event[]> {
    const query = this.eventsRepository.createQueryBuilder('event');
    const conditions: string[] = [];
    const params: Record<string, any> = {};

    if (filters?.hostId) {
      conditions.push('event.hostId = :hostId');
      params.hostId = filters.hostId;
    }
    if (filters?.category) {
      conditions.push('event.category = :category');
      params.category = filters.category;
    }
    if (filters?.startTime) {
      conditions.push('event.startTime >= :startTime');
      params.startTime = filters.startTime;
    }

    if (conditions.length > 0) {
      query.where(conditions.join(' AND '), params);
    }

    return query
      .leftJoinAndSelect('event.host', 'host')
      .orderBy('event.startTime', 'ASC')
      .getMany();
  }

  async findOne(id: string): Promise<Event | null> {
    return this.eventsRepository.findOne({
      where: { id },
      relations: ['host', 'attendees', 'attendees.user'],
    });
  }

  async findNearby(
    latitude: number,
    longitude: number,
    radiusKm: number = 10,
  ): Promise<Event[]> {
    // Simple distance calculation (for production, use PostGIS)
    const events = await this.eventsRepository
      .createQueryBuilder('event')
      .where('event.latitude IS NOT NULL')
      .andWhere('event.longitude IS NOT NULL')
      .andWhere('event.startTime > :now', { now: new Date() })
      .getMany();

    // Filter by distance
    return events.filter((event) => {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        parseFloat(event.latitude.toString()),
        parseFloat(event.longitude.toString()),
      );
      return distance <= radiusKm;
    });
  }

  async joinEvent(eventId: string, userId: string): Promise<EventAttendee> {
    const existing = await this.eventAttendeesRepository.findOne({
      where: { eventId, userId },
    });

    if (existing) {
      return existing;
    }

    const attendee = this.eventAttendeesRepository.create({
      eventId,
      userId,
      status: 'going',
    });

    return this.eventAttendeesRepository.save(attendee);
  }

  async leaveEvent(eventId: string, userId: string): Promise<void> {
    await this.eventAttendeesRepository.delete({ eventId, userId });
  }

  async update(id: string, eventData: Partial<Event>, userId: string): Promise<Event> {
    const event = await this.findOne(id);
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Only host can update event
    if (event.hostId !== userId) {
      throw new ForbiddenException('Only event host can update');
    }

    Object.assign(event, eventData);
    return this.eventsRepository.save(event);
  }

  async delete(id: string, userId: string): Promise<void> {
    const event = await this.findOne(id);
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Only host can delete event
    if (event.hostId !== userId) {
      throw new ForbiddenException('Only event host can delete');
    }

    await this.eventsRepository.remove(event);
  }

  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}



