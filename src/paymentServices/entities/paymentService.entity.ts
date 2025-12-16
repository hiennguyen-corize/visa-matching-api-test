import { BaseEntity } from 'src/common/entities/base.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import {
  PaymentServiceStatus,
  PriceBreakdown,
} from 'src/paymentServices/types/paymentService.type';
import { convertToDecimal } from 'src/utils/decimal';

@Entity('payment_service')
export class PaymentService extends BaseEntity {
  @Column({ name: 'note', type: 'text', nullable: true })
  note: string;

  @ManyToOne(() => ConsultationRequest, (request) => request.paymentServices, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'consultation_request_id' })
  consultationRequest: ConsultationRequest;

  @ManyToOne(() => Service, (service) => service.paymentServices, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'service_id' })
  service: Service;

  @Column({ name: 'stripe_payment_intent_id', type: 'text', nullable: true })
  stripePaymentIntentId?: string;

  @Column({
    name: 'status',
    enum: PaymentServiceStatus,
    default: PaymentServiceStatus.PENDING,
    nullable: true,
  })
  status?: PaymentServiceStatus;

  @Column({
    name: 'due_date',
    nullable: true,
  })
  dueDate: Date;

  @Column({ name: 'paid_at', nullable: true })
  paidAt?: Date;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: convertToDecimal,
  })
  price: number;

  @Column({ name: 'reject_reason', type: 'text', nullable: true })
  rejectReason: string;

  @Column({ type: 'jsonb', nullable: true, name: 'price_breakdown' })
  priceBreakdown: PriceBreakdown;
}
