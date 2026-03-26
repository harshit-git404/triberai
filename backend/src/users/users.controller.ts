import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  UseInterceptors,
  UploadedFile,
  HttpException,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UsersService } from './users.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private usersService: UsersService,
    private cloudinaryService: CloudinaryService,
  ) {}

  @Get('search')
  async searchUsers(@Query('q') query: string) {
    return this.usersService.search(query ?? '');
  }

  @Get(':id')
  async getUser(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Put(':id')
  async updateProfile(
    @Param('id') id: string,
    @Body() profileData: any,
    @Request() req,
  ) {
    // Ensure user can only update their own profile
    if (req.user.id !== id) {
      throw new HttpException('Unauthorized', HttpStatus.FORBIDDEN);
    }
    return this.usersService.update(id, profileData);
  }

  @Post(':id/avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
      },
      fileFilter: (req, file, cb) => {
        const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Invalid file type. Only JPEG, PNG, and WebP are allowed.'), false);
        }
      },
    }),
  )
  async uploadAvatar(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Request() req,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (req.user.id !== id) {
      throw new HttpException('Unauthorized', HttpStatus.FORBIDDEN);
    }

    // Upload buffer to Cloudinary — public_id = userId so re-upload overwrites old image
    const avatarUrl = await this.cloudinaryService.uploadAvatar(id, file.buffer);

    return this.usersService.update(id, { avatar: avatarUrl });
  }

  // ─── Connections ────────────────────────────────────────────────────────────

  @Get('connections/me')
  async getMyConnections(@Request() req) {
    return this.usersService.getConnections(req.user.id);
  }

  @Get('connections/pending')
  async getPendingRequests(@Request() req) {
    return this.usersService.getPendingRequests(req.user.id);
  }

  @Post(':id/connect')
  async sendConnectionRequest(@Param('id') addresseeId: string, @Request() req) {
    return this.usersService.sendConnectionRequest(req.user.id, addresseeId);
  }

  @Put('connections/:connectionId/accept')
  async acceptConnection(@Param('connectionId') connectionId: string, @Request() req) {
    return this.usersService.respondToConnection(connectionId, req.user.id, 'accepted');
  }

  @Put('connections/:connectionId/decline')
  async declineConnection(@Param('connectionId') connectionId: string, @Request() req) {
    return this.usersService.respondToConnection(connectionId, req.user.id, 'declined');
  }

  @Delete('connections/:connectionId')
  async removeConnection(@Param('connectionId') connectionId: string, @Request() req) {
    return this.usersService.removeConnection(connectionId, req.user.id);
  }

  @Get(':id/connection-status')
  async getConnectionStatus(@Param('id') otherId: string, @Request() req) {
    return this.usersService.getConnectionStatus(req.user.id, otherId);
  }

  // ─── Location ─────────────────────────────────────────────────────────────

  /**
   * Update the calling user's live location.
   * Mobile clients call this whenever Haversine distance from the last push > 1 km.
   */
  @Put('location')
  async updateLocation(
    @Body() body: { latitude: number; longitude: number },
    @Request() req,
  ) {
    if (body.latitude === undefined || body.longitude === undefined) {
      throw new HttpException('latitude and longitude are required', HttpStatus.BAD_REQUEST);
    }
    return this.usersService.updateLocation(req.user.id, body.latitude, body.longitude);
  }

  /** Update the user's subscription tier (called after in-app purchase confirmation) */
  @Put('subscription-tier')
  async updateTier(
    @Body() body: { tier: 'free' | 'premium' },
    @Request() req,
  ) {
    return this.usersService.updateSubscriptionTier(req.user.id, body.tier);
  }
}




