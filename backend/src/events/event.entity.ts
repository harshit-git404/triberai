import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { EventAttendee } from './event-attendee.entity';

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  hostId: string;

  @Column()
  title: string;

  @Column('text', { nullable: true })
  description: string;

  @Column()
  category: string;

  @Column()
  locationName: string;

  @Column({ nullable: true })
  placeId: string;

  @Column({ nullable: true })
  formattedAddress: string;

  @Column('jsonb', { nullable: true })
  placeTypes: string[];

  @Column('decimal', { precision: 10, scale: 8, nullable: true })
  @Index()
  latitude: number;

  @Column('decimal', { precision: 11, scale: 8, nullable: true })
  @Index()
  longitude: number;

  @Column('timestamp')
  @Index()
  startTime: Date;

  @Column({ nullable: true })
  durationMinutes: number;

  @Column({ nullable: true })
  imageUrl: string;

  @Column('decimal', { precision: 2, scale: 1, default: 0 })
  minRating: number;

  @Column({ nullable: true })
  maxAttendees: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'hostId' })
  host: User;

  @OneToMany(() => EventAttendee, (attendee) => attendee.event)
  attendees: EventAttendee[];
}



