import { Agency } from 'src/agency/entities/agency.entity';
import { BaseEntity } from 'src/common/entities/base.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { User } from 'src/users/entities/user.entity';
import {
  Entity,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
  Check,
} from 'typeorm';
import { RatingReply } from '../dto/getAllRatingResponse.dto';

@Check(`"star" >= 1 AND "star" <= 5`)
@Entity()
export class Rating extends BaseEntity {
  @Column({ type: 'double precision' })
  star: number;

  @Column({ type: 'text', nullable: true })
  comment: string;

  @Column({ type: 'boolean', default: false, name: 'is_public' })
  isPublic: boolean;

  @ManyToOne(() => Agency, (agency) => agency.ratings)
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @ManyToOne(() => User, (user) => user.ratings)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToOne(() => ConsultationRequest)
  @JoinColumn({ name: 'consultation_request_id' })
  consultationRequest: ConsultationRequest;

  @Column({ type: 'jsonb', nullable: true, name: 'reply' })
  reply: RatingReply;
}
