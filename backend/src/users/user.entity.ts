import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { ChatMember } from '../chats/chat-member.entity';
import { Message } from '../chats/message.entity';

export type SubscriptionTier = 'free' | 'premium';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index()
  email: string;

  @Column()
  password: string;

  @Column({ default: false })
  emailVerified: boolean;

  @Column({ nullable: true })
  emailVerificationToken: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @Column({ nullable: true })
  profession: string;

  @Column({ nullable: true })
  age: number;

  @Column('jsonb', { nullable: true })
  interests: Record<string, number>;

  @Column('jsonb', { nullable: true, default: [] })
  photos: string[];

  // ─── Live location ────────────────────────────────────────────────────────
  @Column('decimal', { precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column('decimal', { precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column('timestamp', { nullable: true })
  lastLocationAt: Date;

  // ─── Subscription tier ────────────────────────────────────────────────────
  @Column({ type: 'varchar', default: 'free' })
  subscriptionTier: SubscriptionTier;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => ChatMember, (chatMember) => chatMember.user)
  chatMembers: ChatMember[];

  @OneToMany(() => Message, (message) => message.sender)
  messages: Message[];
}



