import { BaseEntity } from 'src/common/entities/base.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { Entity, ManyToOne, JoinColumn } from 'typeorm';
import { Supporter } from './supporter.entity';

@Entity('consultation_supporter')
export class ConsultationSupporter extends BaseEntity {
  @ManyToOne(
    () => ConsultationRequest,
    (consultationRequest) => consultationRequest.consultationSupporters,
  )
  @JoinColumn({ name: 'consultation_request_id' })
  consultationRequest: ConsultationRequest;

  @ManyToOne(() => Supporter, (supporter) => supporter.consultationSupporters)
  @JoinColumn({ name: 'supporter_id' })
  supporter: Supporter;
}
