import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { User } from 'src/users/entities/user.entity';
import { Agency } from 'src/agency/entities/agency.entity';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';
import { TwilioRoom } from 'src/twilio/entities/twilioRoom.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { Rating } from 'src/ratings/entities/rating.entity';
import { MailHistoryObject } from 'src/mails/types/mailHistory.type';
import { Complaint } from 'src/complaints/entities/complaint.entity';
import { ConsultationSupporter } from 'src/supporter/entities/consultationSupporter.entity';

@Entity('consultation_request')
export class ConsultationRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'full_name', type: 'text', nullable: false })
  fullName: string;

  @ManyToOne(() => User, (user) => user.consultationRequests, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Agency, (agency) => agency.consultationRequests, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @Column({ type: 'text', nullable: true })
  location: string;

  @ManyToOne(() => VisaType, (visaType) => visaType.consultationRequests, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'visa_type_id' })
  visaType: VisaType;

  @Column({
    name: 'has_passport',
    nullable: false,
    type: 'boolean',
    default: true,
  })
  hasPassport: boolean;

  @Column({ name: 'travel_date', nullable: false })
  travelDate: Date;

  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({
    type: 'varchar',
    nullable: false,
    default: ConsultationRequestStatus.PENDING,
  })
  status: ConsultationRequestStatus;

  @Column({ type: 'jsonb', nullable: true, name: 'check_list' })
  checkList: object;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => TwilioRoom, (twilioRoom) => twilioRoom.consultationRequest, {
    onDelete: 'CASCADE',
  })
  twilioRoom: TwilioRoom;

  @OneToOne(
    () => VisaApplication,
    (visaApplication) => visaApplication.consultationRequest,
  )
  visaApplication: VisaApplication;

  @OneToOne(() => Rating, (rating) => rating.consultationRequest, {
    onDelete: 'CASCADE',
  })
  rating: Rating;

  @OneToMany(
    () => PaymentService,
    (paymentService) => paymentService.consultationRequest,
  )
  paymentServices: PaymentService[];

  @Column({ type: 'jsonb', nullable: true, name: 'mail_history' })
  mailHistory: MailHistoryObject;

  @OneToOne(() => Complaint, (complaint) => complaint.consultationRequest)
  complaint: Complaint;

  @OneToMany(
    () => ConsultationSupporter,
    (consultationSupporter) => consultationSupporter.consultationRequest,
  )
  consultationSupporters: ConsultationSupporter[];
}
