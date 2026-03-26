import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  Request,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { InterestGroupsService } from './interest-groups.service';
import { UsersService } from '../users/users.service';
import { TIER_LIMITS } from './interest-group.constants';

@Controller('interest-groups')
@UseGuards(JwtAuthGuard)
export class InterestGroupsController {
  constructor(
    private readonly interestGroupsService: InterestGroupsService,
    private readonly usersService: UsersService,
  ) {}

  /** List all predefined interest groups */
  @Get()
  findAll() {
    return this.interestGroupsService.findAll();
  }

  /**
   * Get X closest members for a given interest group.
   * Caller may pass ?latitude=&longitude= to override their stored location.
   */
  @Get(':slug/members')
  async getMembers(
    @Param('slug') slug: string,
    @Query('latitude') latQ: string,
    @Query('longitude') lngQ: string,
    @Request() req,
  ) {
    const user = await this.usersService.findOne(req.user.id);
    const latitude = latQ ? parseFloat(latQ) : +user?.latitude;
    const longitude = lngQ ? parseFloat(lngQ) : +user?.longitude;

    if (!latitude || !longitude) {
      throw new BadRequestException(
        'Location not available. Please update your location first.',
      );
    }

    const tier = (user?.subscriptionTier ?? 'free') as 'free' | 'premium';
    const { x } = TIER_LIMITS[tier];

    const members = await this.interestGroupsService.getMembersNearby(
      slug,
      latitude,
      longitude,
      x,
      req.user.id,
    );

    return {
      slug,
      tier,
      limit: x,
      members,
    };
  }

  /** Get posts visible to the current user in an interest group */
  @Get(':slug/posts')
  async getPosts(@Param('slug') slug: string, @Request() req) {
    return this.interestGroupsService.getPostsForUser(slug, req.user.id);
  }

  /**
   * Create a proximity post in an interest group.
   * The post is delivered to the Y closest users who share the interest.
   */
  @Post(':slug/posts')
  async createPost(
    @Param('slug') slug: string,
    @Body() body: { content: string; latitude?: number; longitude?: number },
    @Request() req,
  ) {
    const user = await this.usersService.findOne(req.user.id);
    const latitude = body.latitude ?? +user?.latitude;
    const longitude = body.longitude ?? +user?.longitude;
    const tier = (user?.subscriptionTier ?? 'free') as 'free' | 'premium';

    return this.interestGroupsService.createPost(
      slug,
      req.user.id,
      body.content,
      latitude,
      longitude,
      tier,
    );
  }

  /** Toggle like on an interest-group post */
  @Post(':slug/posts/:postId/like')
  async toggleLike(
    @Param('postId') postId: string,
    @Request() req,
  ) {
    return this.interestGroupsService.toggleLike(postId, req.user.id);
  }
}
