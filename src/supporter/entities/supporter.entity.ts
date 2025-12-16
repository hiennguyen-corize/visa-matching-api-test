import { BaseEntity } from 'src/common/entities/base.entity';
import { User } from 'src/users/entities/user.entity';
import {
  Entity,
  Column,
  OneToOne,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { SupporterStatus } from '../types/supporter.type';
import { Agency } from 'src/agency/entities/agency.entity';
import { ActiveDateDto } from '../dto/activeDate.dto';
import { ConsultationSupporter } from './consultationSupporter.entity';

@Entity('supporter')
export class Supporter extends BaseEntity {
  @OneToOne(() => User, (user) => user.supporter, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user: User;

  @ManyToOne(() => Agency, (agency) => agency.supporters)
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @OneToMany(
    () => ConsultationSupporter,
    (consultationSupporter) => consultationSupporter.supporter,
  )
  consultationSupporters: ConsultationSupporter[];

  @Column({ type: 'text', nullable: true })
  company: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'jsonb', nullable: true, name: 'info_detail' })
  infoDetail: object;

  @Column({
    type: 'enum',
    enum: SupporterStatus,
    default: SupporterStatus.ACTIVE,
  })
  status: SupporterStatus;

  @Column({ type: 'jsonb', nullable: true, name: 'active_date' })
  activeDate: ActiveDateDto;
}
