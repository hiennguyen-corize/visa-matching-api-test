import { Column, Entity, OneToMany } from 'typeorm';
import { VisaTermType } from 'src/visaTypes/types/visaType.type';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Translations } from 'src/common/types/translation';
import { TranslatableEntity } from 'src/common/decorators/translatableColumn';
import { FIELD_NAME_VISA_TYPE } from 'src/utils/constants';

type VisaKeys = 'name';

const VisaTypeBase = TranslatableEntity<VisaKeys, typeof BaseEntity>(
  BaseEntity,
  [FIELD_NAME_VISA_TYPE],
);

@Entity('visa_type')
export class VisaType extends VisaTypeBase {
  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string;

  @Column({
    type: 'varchar',
    nullable: false,
    default: VisaTermType.SHORT_TERM,
  })
  type: VisaTermType;

  @OneToMany(() => Service, (service) => service.visaType)
  services: Service[];

  @OneToMany(
    () => ConsultationRequest,
    (consultationRequest) => consultationRequest.visaType,
    { onDelete: 'CASCADE' },
  )
  consultationRequests: ConsultationRequest[];

  translations: Translations<VisaKeys>;

  @Column({ type: 'jsonb', nullable: true, name: 'documents_required' })
  documentsRequired: object;
}
