import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('visits')
export class Visit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index()
  userId: string;

  @Column()
  placeName: string;

  @Column({ nullable: true })
  placeId: string;

  @Column({ nullable: true })
  formattedAddress: string;

  @Column('jsonb', { nullable: true })
  placeTypes: string[];

  @Column({ nullable: true })
  category: string;

  @Column('decimal', { precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column('decimal', { precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column('timestamp')
  @Index()
  checkInTime: Date;

  @Column('timestamp', { nullable: true })
  checkOutTime: Date;

  /** Chat group auto-created after 10 minutes dwell */
  @Column({ nullable: true })
  visitGroupId: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;
}



