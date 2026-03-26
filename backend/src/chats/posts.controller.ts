import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PostsService } from './posts.service';

@Controller('groups/:groupId/posts')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(private postsService: PostsService) {}

  @Get()
  async getPosts(@Param('groupId') groupId: string, @Request() req) {
    return this.postsService.findByGroup(groupId, req.user.id);
  }

  @Post()
  async createPost(
    @Param('groupId') groupId: string,
    @Body() body: { content: string },
    @Request() req,
  ) {
    return this.postsService.create(groupId, req.user.id, body.content);
  }

  @Post(':postId/like')
  async toggleLike(
    @Param('groupId') _groupId: string,
    @Param('postId') postId: string,
    @Request() req,
  ) {
    return this.postsService.toggleLike(postId, req.user.id);
  }
}








