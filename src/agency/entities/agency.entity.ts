import { BaseEntity } from 'src/common/entities/base.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { Rating } from 'src/ratings/entities/rating.entity';
import { Supporter } from 'src/supporter/entities/supporter.entity';
import { SupporterPayment } from 'src/supporterPayment/entities/supporterPayment.entity';
import { TwilioRoom } from 'src/twilio/entities/twilioRoom.entity';
import { User } from 'src/users/entities/user.entity';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { Entity, Column, OneToOne, JoinColumn, OneToMany } from 'typeorm';

@Entity('agency')
export class Agency extends BaseEntity {
  @OneToOne(() => User, (user) => user.agency, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user: User;

  @Column({ type: 'text', nullable: true })
  company: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  businessNumber: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'text', nullable: true })
  bankAccountInfo: string;

  @Column('text', { array: true, nullable: true })
  language: string[];

  @Column({ type: 'jsonb', nullable: true, name: 'info_detail' })
  infoDetail: object;

  @Column({ type: 'boolean', default: false, name: 'is_verified' })
  isVerified: boolean;

  @OneToMany(() => Service, (service) => service.agency, {
    onDelete: 'CASCADE',
  })
  services: Service[];

  @OneToMany(
    () => ConsultationRequest,
    (consultationRequest) => consultationRequest.agency,
    { onDelete: 'CASCADE' },
  )
  consultationRequests: ConsultationRequest[];

  @OneToMany(() => TwilioRoom, (twilioRoom) => twilioRoom.agency)
  twilioRooms: TwilioRoom[];

  @Column({ type: 'text', nullable: true })
  description: string;

  @OneToMany(() => Rating, (rating) => rating.agency, { onDelete: 'CASCADE' })
  ratings: Rating[];

  @OneToMany(() => Supporter, (supporter) => supporter.agency, {
    onDelete: 'CASCADE',
  })
  supporters: Supporter[];

  @OneToMany(
    () => SupporterPayment,
    (supporterPayment) => supporterPayment.agency,
    {
      onDelete: 'CASCADE',
    },
  )
  supporterPayments: SupporterPayment[];
}
