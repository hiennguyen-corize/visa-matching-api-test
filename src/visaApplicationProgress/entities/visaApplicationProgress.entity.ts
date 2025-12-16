import { BaseEntity } from 'src/common/entities/base.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';

@Entity()
export class VisaApplicationProgress extends BaseEntity {
  @ManyToOne(
    () => VisaApplication,
    (visaApplication) => visaApplication.progresses,
  )
  @JoinColumn({ name: 'visa_application_id' })
  visaApplication: VisaApplication;

  @Column({ type: 'jsonb', nullable: true })
  progress: object;
}
