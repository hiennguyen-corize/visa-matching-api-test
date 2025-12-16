import { VisaAttachmentFile } from 'src/visaAttachmentFile/entities/visaAttachmentFile.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToOne,
} from 'typeorm';

@Entity()
export class File {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'original_name',
    nullable: false,
  })
  originalName: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  url: string;

  @Column({ type: 'varchar', length: 150, nullable: true, name: 'mime_type' })
  mimeType: string;

  @Column('bigint')
  size: number;

  @Column({ type: 'boolean', default: true, name: 'is_public' })
  isPublic: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  @OneToOne(
    () => VisaAttachmentFile,
    (visaAttachmentFile) => visaAttachmentFile.file,
    { onDelete: 'CASCADE' },
  )
  visaAttachmentFile: VisaAttachmentFile;
}
