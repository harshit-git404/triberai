import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Post } from '../chats/post.entity';
import { PostLike } from '../chats/post-like.entity';
import { ChatGateway } from '../chats/chat.gateway';
import {
  INTEREST_GROUPS,
  TIER_LIMITS,
  InterestGroupMeta,
} from './interest-group.constants';
import { haversineKm } from '../common/utils/haversine';

export type UserTier = 'free' | 'premium';

/** ~55 km bounding-box pre-filter delta in degrees */
const BOX_DELTA = 0.5;

@Injectable()
export class InterestGroupsService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,
    @InjectRepository(PostLike)
    private likesRepository: Repository<PostLike>,
    private chatGateway: ChatGateway,
  ) {}

  // ─── Group metadata ───────────────────────────────────────────────────────

  findAll(): InterestGroupMeta[] {
    return INTEREST_GROUPS;
  }

  findOne(slug: string): InterestGroupMeta {
    const group = INTEREST_GROUPS.find((g) => g.slug === slug);
    if (!group) throw new NotFoundException(`Interest group "${slug}" not found`);
    return group;
  }

  // ─── Proximity members ────────────────────────────────────────────────────

  /**
   * Return up to `limit` users who share the given interest slug,
   * sorted by ascending distance from (latitude, longitude).
   * Uses a SQL bounding-box pre-filter + JS Haversine sort.
   */
  async getMembersNearby(
    slug: string,
    latitude: number,
    longitude: number,
    limit: number,
    excludeUserId?: string,
  ): Promise<Array<User & { distance: number }>> {
    this.findOne(slug); // validate slug

    const qb = this.usersRepository
      .createQueryBuilder('user')
      .where('user.latitude IS NOT NULL')
      .andWhere('user.longitude IS NOT NULL')
      .andWhere('user.latitude BETWEEN :minLat AND :maxLat', {
        minLat: latitude - BOX_DELTA,
        maxLat: latitude + BOX_DELTA,
      })
      .andWhere('user.longitude BETWEEN :minLng AND :maxLng', {
        minLng: longitude - BOX_DELTA,
        maxLng: longitude + BOX_DELTA,
      });

    if (excludeUserId) {
      qb.andWhere('user.id != :excludeUserId', { excludeUserId });
    }

    const candidates = await qb.getMany();

    // Filter by interest slug (case-insensitive key match)
    const interested = candidates.filter((u) => {
      if (!u.interests) return false;
      return Object.keys(u.interests).some(
        (k) => k.toLowerCase() === slug.toLowerCase(),
      );
    });

    // Sort by distance, slice to limit
    return interested
      .map((u) => ({
        ...u,
        distance: haversineKm(latitude, longitude, +u.latitude, +u.longitude),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, limit);
  }

  // ─── Proximity posts ──────────────────────────────────────────────────────

  /**
   * Create a post in an interest group that is delivered only to the Y
   * closest users who share that interest (based on the poster's location).
   */
  async createPost(
    slug: string,
    authorId: string,
    content: string,
    latitude: number,
    longitude: number,
    tier: UserTier,
  ): Promise<any> {
    this.findOne(slug); // validate slug

    if (!content?.trim()) throw new BadRequestException('Content cannot be empty');
    if (!latitude || !longitude)
      throw new BadRequestException('Location is required to post in an interest group');

    const { y } = TIER_LIMITS[tier] ?? TIER_LIMITS.free;

    // Find Y closest users with this interest
    const nearbyUsers = await this.getMembersNearby(slug, latitude, longitude, y, authorId);
    const targetUserIds = [authorId, ...nearbyUsers.map((u) => u.id)];

    const post = this.postsRepository.create({
      groupId: `ig:${slug}`,
      authorId,
      content: content.trim(),
      latitude,
      longitude,
      targetUserIds,
    });

    const saved = await this.postsRepository.save(post);
    const full = await this.postsRepository.findOne({
      where: { id: saved.id },
      relations: ['author'],
    });

    // Notify each targeted user (except the author) in real-time
    for (const userId of nearbyUsers.map((u) => u.id)) {
      this.chatGateway.emitToUser(userId, 'new-interest-group-post', {
        post: full,
        interestGroupSlug: slug,
      });
    }

    return {
      ...full,
      likes: 0,
      isLikedByMe: false,
      comments: [],
      timestamp: full.createdAt,
      targetUserIds,
    };
  }

  /**
   * Get all posts in an interest group that are visible to `currentUserId`.
   * A post is visible if the user is in targetUserIds OR is the author.
   */
  async getPostsForUser(slug: string, currentUserId: string): Promise<any[]> {
    this.findOne(slug);

    const groupId = `ig:${slug}`;

    // PostgreSQL jsonb contains operator: targetUserIds @> '["userId"]'
    const posts = await this.postsRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.groupId = :groupId', { groupId })
      .andWhere(
        '(post.authorId = :userId OR post.targetUserIds @> :userIdArr::jsonb)',
        {
          userId: currentUserId,
          userIdArr: JSON.stringify([currentUserId]),
        },
      )
      .orderBy('post.createdAt', 'DESC')
      .getMany();

    const postIds = posts.map((p) => p.id);
    let likedPostIds = new Set<string>();
    if (postIds.length > 0) {
      const likes = await this.likesRepository
        .createQueryBuilder('pl')
        .where('pl.userId = :userId AND pl.postId IN (:...postIds)', {
          userId: currentUserId,
          postIds,
        })
        .getMany();
      likedPostIds = new Set(likes.map((l) => l.postId));
    }

    return posts.map((p) => ({
      id: p.id,
      groupId: p.groupId,
      author: p.author,
      content: p.content,
      likesCount: p.likesCount,
      likes: p.likesCount,
      isLikedByMe: likedPostIds.has(p.id),
      comments: [],
      createdAt: p.createdAt,
      timestamp: p.createdAt,
      targetUserIds: p.targetUserIds,
    }));
  }

  // ─── Like toggle (delegates to PostLike table) ────────────────────────────

  async toggleLike(
    postId: string,
    userId: string,
  ): Promise<{ liked: boolean; likesCount: number }> {
    const post = await this.postsRepository.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const existing = await this.likesRepository.findOne({
      where: { postId, userId },
    });

    if (existing) {
      await this.likesRepository.delete({ postId, userId });
      post.likesCount = Math.max(0, post.likesCount - 1);
    } else {
      const like = this.likesRepository.create({ postId, userId });
      await this.likesRepository.save(like);
      post.likesCount += 1;
    }

    await this.postsRepository.save(post);
    return { liked: !existing, likesCount: post.likesCount };
  }
}
