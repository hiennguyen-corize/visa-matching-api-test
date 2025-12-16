import { BaseEntity } from 'src/common/entities/base.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { ComplaintStatus } from '../types/complaint.type';

@Entity()
export class Complaint extends BaseEntity {
  @Column({ type: 'text', nullable: false })
  description: string;

  @OneToOne(() => ConsultationRequest, (request) => request.complaint, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'consultation_request_id' })
  consultationRequest: ConsultationRequest;

  @Column({
    type: 'enum',
    enum: ComplaintStatus,
    nullable: false,
    default: ComplaintStatus.NEW,
  })
  status: ComplaintStatus;
}
