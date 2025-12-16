import { BaseEntity } from 'src/common/entities/base.entity';
import { File } from 'src/storages/entities/file.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { Entity, JoinColumn, OneToOne, ManyToOne, Column } from 'typeorm';
import { VisaFileType } from '../types/visaFileType.type';

@Entity()
export class VisaAttachmentFile extends BaseEntity {
  @OneToOne(() => File, (file) => file.visaAttachmentFile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'file_id' })
  file: File;

  @ManyToOne(
    () => VisaApplication,
    (visaApplication) => visaApplication.visaAttachmentFiles,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'visa_application_id' })
  visaApplication: VisaApplication;

  @Column({ type: 'varchar', nullable: false, default: VisaFileType.USER })
  type: VisaFileType;
}
