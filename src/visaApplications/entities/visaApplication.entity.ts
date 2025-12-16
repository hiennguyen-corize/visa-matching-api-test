import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { User } from 'src/users/entities/user.entity';
import { BaseEntity } from 'src/common/entities/base.entity';
import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { VisaApplicationStatus } from '../types/visaApplication.type';
import { VisaAttachmentFile } from 'src/visaAttachmentFile/entities/visaAttachmentFile.entity';
import { VisaApplicationProgress } from 'src/visaApplicationProgress/entities/visaApplicationProgress.entity';

@Entity()
export class VisaApplication extends BaseEntity {
  @Column({ type: 'jsonb', nullable: true, name: 'info_application' })
  infoApplication: object;

  @Column({ default: VisaApplicationStatus.PENDING })
  status: VisaApplicationStatus;

  @ManyToOne(() => User, (user) => user.visaApplications, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToOne(
    () => ConsultationRequest,
    (consultationRequest) => consultationRequest.visaApplication,
    { nullable: true, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'consultation_request_id' })
  consultationRequest: ConsultationRequest;

  @Column({ type: 'int', array: true, name: 'service_ids', nullable: true })
  serviceIds: number[];

  @OneToMany(
    () => VisaAttachmentFile,
    (visaAttachmentFile) => visaAttachmentFile.visaApplication,
  )
  visaAttachmentFiles: VisaAttachmentFile[];

  @OneToMany(
    () => VisaApplicationProgress,
    (progress) => progress.visaApplication,
  )
  progresses: VisaApplicationProgress[];

  @Column({ type: 'jsonb', nullable: true, name: 'info_application_comment' })
  infoApplicationComment: object;
}
