import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post } from './post.entity';
import { PostLike } from './post-like.entity';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,
    @InjectRepository(PostLike)
    private likesRepository: Repository<PostLike>,
  ) {}

  async findByGroup(groupId: string, currentUserId: string): Promise<any[]> {
    const posts = await this.postsRepository.find({
      where: { groupId },
      relations: ['author'],
      order: { createdAt: 'DESC' },
    });

    // Get all likes by the current user for these post ids
    const postIds = posts.map(p => p.id);
    let likedPostIds = new Set<string>();
    if (postIds.length > 0) {
      const likes = await this.likesRepository
        .createQueryBuilder('pl')
        .where('pl.userId = :userId AND pl.postId IN (:...postIds)', { userId: currentUserId, postIds })
        .getMany();
      likedPostIds = new Set(likes.map(l => l.postId));
    }

    return posts.map(p => ({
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
    }));
  }

  async create(groupId: string, authorId: string, content: string): Promise<any> {
    const post = this.postsRepository.create({ groupId, authorId, content });
    const saved = await this.postsRepository.save(post);
    // Load with relations
    const full = await this.postsRepository.findOne({ where: { id: saved.id }, relations: ['author'] });
    return { ...full, likes: 0, isLikedByMe: false, comments: [], timestamp: full.createdAt };
  }

  async toggleLike(postId: string, userId: string): Promise<{ liked: boolean; likesCount: number }> {
    const post = await this.postsRepository.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const existing = await this.likesRepository.findOne({ where: { postId, userId } });
    if (existing) {
      await this.likesRepository.delete({ postId, userId });
      post.likesCount = Math.max(0, post.likesCount - 1);
      await this.postsRepository.save(post);
      return { liked: false, likesCount: post.likesCount };
    } else {
      const like = this.likesRepository.create({ postId, userId });
      await this.likesRepository.save(like);
      post.likesCount += 1;
      await this.postsRepository.save(post);
      return { liked: true, likesCount: post.likesCount };
    }
  }
}
