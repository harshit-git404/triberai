import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { Event } from './event.entity';
import { User } from '../users/user.entity';

@Entity('event_attendees')
export class EventAttendee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  eventId: string;

  @Column()
  userId: string;

  @Column({ default: 'going' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Event, (event) => event.attendees)
  @JoinColumn({ name: 'eventId' })
  event: Event;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;
}







