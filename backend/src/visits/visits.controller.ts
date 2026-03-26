import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { VisitsService } from './visits.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('visits')
@UseGuards(JwtAuthGuard)
export class VisitsController {
  constructor(private visitsService: VisitsService) {}

  @Post('checkin')
  async checkIn(@Body() visitData: any, @Request() req) {
    return this.visitsService.checkIn({
      ...visitData,
      userId: req.user.id,
      checkInTime: visitData.checkInTime ? new Date(visitData.checkInTime) : new Date(),
    });
  }

  @Post(':id/checkout')
  async checkOut(@Param('id') id: string) {
    return this.visitsService.checkOut(id);
  }

  @Get('nearby')
  async getNearbyVisits(
    @Query('latitude') latitude: string,
    @Query('longitude') longitude: string,
    @Query('radius') radius: string,
  ) {
    return this.visitsService.findNearby(
      parseFloat(latitude),
      parseFloat(longitude),
      radius ? parseFloat(radius) : 1,
    );
  }

  @Get('recent')
  async getRecentVisits(@Request() req) {
    return this.visitsService.getRecentVisits(req.user.id);
  }

  @Get(':placeId/nearby')
  async getNearbyPeople(@Param('placeId') placeId: string, @Request() req) {
    return this.visitsService.getNearbyPeople(placeId, req.user.id);
  }

  @Get(':id/attendees')
  async getAttendees(@Param('id') id: string) {
    return this.visitsService.getAttendees(id);
  }

  /**
   * Ensure a location group chat exists for this visit.
   * Creates one the first time; subsequent calls just sync new nearby users in.
   * Returns { chat, memberCount, members }.
   */
  @Post(':id/group')
  async ensureGroup(@Param('id') id: string, @Request() req) {
    return this.visitsService.ensureVisitGroup(id, req.user.id);
  }
}







