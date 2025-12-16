import { BaseEntity } from 'src/common/entities/base.entity';
import { Column, Entity } from 'typeorm';

@Entity('system')
export class System extends BaseEntity {
  @Column({ unique: true, nullable: false })
  key: string;

  @Column({ nullable: false })
  value: string;

  @Column({ name: 'is_private', default: false })
  isPrivate: boolean;
}
