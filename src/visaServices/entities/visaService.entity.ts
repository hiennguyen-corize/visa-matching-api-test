import {
  Entity,
  Column,
  JoinColumn,
  ManyToOne,
  OneToMany,
  Index,
} from 'typeorm';
import { Agency } from 'src/agency/entities/agency.entity';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';
import { convertToDecimal } from 'src/utils/decimal';
import { BaseEntity } from 'src/common/entities/base.entity';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { File } from 'src/storages/entities/file.entity';
@Entity('service')
@Index(['name'], { fulltext: true })
export class Service extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ManyToOne(() => File, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'thumbnail_id' })
  file?: File;

  @Column({ type: 'jsonb', nullable: true })
  requirement: object;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: convertToDecimal,
  })
  price: number;

  @Column({ type: 'boolean', default: false, name: 'is_public' })
  isPublic: boolean;

  @Column({ type: 'varchar', length: 255 })
  processing: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', name: 'prefecture_id' })
  prefectureId: number;

  @ManyToOne(() => Agency, (agency) => agency.services, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @Column({ type: 'int', name: 'visa_type_id' })
  visaTypeId: number;

  @ManyToOne(() => VisaType, (visa) => visa.services, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'visa_type_id' })
  visaType: VisaType;

  @OneToMany(() => PaymentService, (paymentService) => paymentService.service)
  paymentServices: PaymentService[];
}
