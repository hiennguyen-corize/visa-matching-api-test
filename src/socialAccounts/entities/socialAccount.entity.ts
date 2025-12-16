import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  OneToOne,
  DeleteDateColumn,
} from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { SocialAccountType } from '../types/socialAccount.type';

@Entity('social_account')
@Unique(['provider', 'providerId'])
export class SocialAccount {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'provider', type: 'varchar', length: 50 })
  provider: SocialAccountType;

  @Column({ type: 'varchar', length: 255, name: 'provider_id' })
  providerId: string;

  @OneToOne(() => User, (user) => user.socialAccount, { onDelete: 'CASCADE' })
  user: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
