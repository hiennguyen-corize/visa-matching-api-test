import {
  Entity,
  Column,
  OneToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { UserRole } from '../types/user.type';
import { RefreshToken } from 'src/tokens/entities/refreshToken.entity';
import { SocialAccount } from 'src/socialAccounts/entities/socialAccount.entity';
import { Agency } from 'src/agency/entities/agency.entity';
import { Exclude } from 'class-transformer';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { Notification } from 'src/notifications/entities/notification.entity';
import { TwilioRoom } from 'src/twilio/entities/twilioRoom.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { BaseEntity } from 'src/common/entities/base.entity';
import { StripeCustomer } from 'src/stripeCustomer/entities/stripeCustomer.entity';
import { Rating } from 'src/ratings/entities/rating.entity';
import { Supporter } from 'src/supporter/entities/supporter.entity';

@Entity('user')
@Index(['fullName'], { fulltext: true })
export class User extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @Exclude()
  password: string;

  @Column({ type: 'varchar', name: 'user_name', length: 255, nullable: true })
  userName: string;

  @Column({ type: 'varchar', name: 'full_name', length: 255, nullable: true })
  fullName: string;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'phone_number',
    nullable: true,
    unique: true,
  })
  phoneNumber: string;

  @Column({ type: 'varchar', nullable: false, default: UserRole.USER })
  role: UserRole;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'boolean', default: false, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_business' })
  isBusiness: boolean;

  @Column({ type: 'boolean', default: false, name: 'agreed_terms' })
  agreedTerms: boolean;

  @OneToOne(() => RefreshToken, (refreshToken) => refreshToken.user, {
    cascade: true,
  })
  refreshToken: RefreshToken;

  @OneToOne(() => SocialAccount, (sa) => sa.user, {
    cascade: true,
  })
  @JoinColumn()
  socialAccount: SocialAccount;

  @OneToOne(() => Agency, (agency) => agency.user, { onDelete: 'CASCADE' })
  agency?: Agency;

  @OneToOne(() => Supporter, (supporter) => supporter.user, {
    onDelete: 'CASCADE',
  })
  supporter: Supporter;

  @OneToMany(
    () => ConsultationRequest,
    (consultationRequest) => consultationRequest.user,
    { onDelete: 'CASCADE' },
  )
  consultationRequests: ConsultationRequest[];

  @OneToMany(() => Notification, (notification) => notification.author, {
    onDelete: 'CASCADE',
  })
  notificationsAuthor: Notification[];

  @OneToMany(() => Notification, (notification) => notification.receiver, {
    onDelete: 'CASCADE',
  })
  notificationsReceiver: Notification[];

  @OneToMany(() => TwilioRoom, (twilio) => twilio.user)
  twilioRooms: TwilioRoom[];

  @OneToMany(() => VisaApplication, (visaApplication) => visaApplication.user)
  visaApplications: VisaApplication[];

  @OneToMany(() => Rating, (rating) => rating.user, { onDelete: 'CASCADE' })
  ratings: Rating[];

  @OneToOne(
    () => StripeCustomer,
    (stripeCustomer) => stripeCustomer.stripe_customer_id,
  )
  stripeCustomer: StripeCustomer;
}
