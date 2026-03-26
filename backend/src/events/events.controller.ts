import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { EventsService } from './events.service';
import { MapsService } from '../maps/maps.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
  constructor(
    private eventsService: EventsService,
    private mapsService: MapsService,
    private cloudinaryService: CloudinaryService,
  ) {}

  @Get()
  async getEvents(@Query() query: any) {
    // Return all events so the frontend can filter by tab (upcoming / past / suggested)
    return this.eventsService.findAll({
      category: query.category,
    });
  }

  @Get('nearby')
  async getNearbyEvents(
    @Query('latitude') latitude: string,
    @Query('longitude') longitude: string,
    @Query('radius') radius: string,
  ) {
    return this.eventsService.findNearby(
      parseFloat(latitude),
      parseFloat(longitude),
      radius ? parseFloat(radius) : 10,
    );
  }

  @Get(':id')
  async getEvent(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Post()
  async createEvent(@Body() eventData: any, @Request() req) {
    // Accept either `time` (mobile legacy) or `startTime`
    if (eventData.time && !eventData.startTime) {
      eventData.startTime = eventData.time;
      delete eventData.time;
    }
    // Accept duration string like "2 hours" → convert to minutes
    if (typeof eventData.duration === 'string' && !eventData.durationMinutes) {
      const match = eventData.duration.match(/(\d+(\.\d+)?)\s*(hour|hr|min|minute)/i);
      if (match) {
        const val = parseFloat(match[1]);
        const unit = match[3].toLowerCase();
        eventData.durationMinutes = unit.startsWith('h') ? Math.round(val * 60) : Math.round(val);
      }
      delete eventData.duration;
    }
    return this.eventsService.create(req.user, eventData);
  }

  @Put(':id')
  async updateEvent(
    @Param('id') id: string,
    @Body() eventData: any,
    @Request() req,
  ) {
    return await this.eventsService.update(id, eventData, req.user.id);
  }

  @Delete(':id')
  async deleteEvent(@Param('id') id: string, @Request() req) {
    await this.eventsService.delete(id, req.user.id);
    return { success: true, message: 'Event deleted successfully' };
  }

  @Post(':id/join')
  async joinEvent(@Param('id') id: string, @Request() req) {
    return this.eventsService.joinEvent(id, req.user.id);
  }

  @Delete(':id/join')
  async leaveEvent(@Param('id') id: string, @Request() req) {
    await this.eventsService.leaveEvent(id, req.user.id);
    return { success: true };
  }

  @Post(':id/image')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
      fileFilter: (req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
        if (allowed.includes(file.mimetype)) cb(null, true);
        else cb(new BadRequestException('Only JPEG, PNG, and WebP images are allowed'), false);
      },
    }),
  )
  async uploadEventImage(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Request() req,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');

    // Only the host can update the event image
    const event = await this.eventsService.findOne(id);
    if (!event) throw new BadRequestException('Event not found');

    const imageUrl = await this.cloudinaryService.uploadEventImage(id, file.buffer);
    return this.eventsService.update(id, { imageUrl }, req.user.id);
  }

  @Get('suggestions/nearby-places')
  async getNearbyPlacesSuggestions(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('radius') radius?: string,
    @Query('type') type?: string,
  ) {
    return this.mapsService.findNearbyPlaces(
      parseFloat(lat),
      parseFloat(lng),
      radius ? parseFloat(radius) : 1000,
      type,
    );
  }
}



