import { Agency } from 'src/agency/entities/agency.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { User } from 'src/users/entities/user.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('twilio_room')
export class TwilioRoom {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    name: 'conversation_sid',
    type: 'varchar',
    length: 255,
    nullable: false,
    unique: true,
  })
  conversationSid: string;

  @ManyToOne(() => User, (user) => user.twilioRooms, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Agency, (agency) => agency.twilioRooms, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @OneToOne(
    () => ConsultationRequest,
    (consultationRequest) => consultationRequest.twilioRoom,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'consultation_id' })
  consultationRequest: ConsultationRequest;

  @Column({ type: 'text', nullable: true })
  title: string;

  @Column({ type: 'text', name: 'room_name', nullable: true })
  roomName: string;

  @Column({ type: 'boolean', nullable: true, default: true })
  status: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
