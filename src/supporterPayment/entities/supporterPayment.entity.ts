import { BaseEntity } from 'src/common/entities/base.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { SupporterPaymentStatus } from '../types/supporterPayment.type';
import { convertToDecimal } from 'src/utils/decimal';
import { Agency } from 'src/agency/entities/agency.entity';

@Entity('supporter_payment')
export class SupporterPayment extends BaseEntity {
  @ManyToOne(() => Agency, (agency) => agency.supporterPayments)
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: convertToDecimal,
  })
  price: number;

  @Column({ name: 'payment_date', type: 'date', nullable: true })
  paymentDate: Date;

  @Column({ name: 'stripe_payment_intent_id', type: 'text', nullable: true })
  stripePaymentIntentId?: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SupporterPaymentStatus,
    default: SupporterPaymentStatus.PENDING,
  })
  status: SupporterPaymentStatus;
}
