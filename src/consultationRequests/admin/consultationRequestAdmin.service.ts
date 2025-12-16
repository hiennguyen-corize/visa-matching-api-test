import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Pagination } from 'nestjs-typeorm-paginate';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { paginateItems } from 'src/utils/paginate.util';
import { Repository } from 'typeorm';

@Injectable()
export class ConsultationRequestsAdminService {
  constructor(
    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepository: Repository<ConsultationRequest>,
  ) {}

  async getAll(
    options: PaginateRequestDto,
  ): Promise<Pagination<ConsultationRequest>> {
    const queryBuilder = await this.consultationRequestRepository
      .createQueryBuilder('consultation')
      .leftJoin('consultation.user', 'user')
      .leftJoin('consultation.visaType', 'visaType')
      .leftJoin('consultation.agency', 'agency')
      .leftJoin('consultation.twilioRoom', 'twilioRoom')
      .leftJoinAndSelect('agency.user', 'agencyUser')
      .select([
        'consultation.id',
        'consultation.fullName',
        'consultation.location',
        'consultation.status',
        'consultation.hasPassport',
        'consultation.travelDate',
        'consultation.note',
        'consultation.createdAt',
        'consultation.updatedAt',
      ])
      .addSelect(['user.id', 'user.email', 'user.phoneNumber', 'user.avatar'])
      .addSelect(['twilioRoom.id'])
      .addSelect(['visaType.id', 'visaType.name', 'visaType.type'])
      .addSelect([
        'agency.id',
        'agency.company',
        'agency.businessNumber',
        'agency.address',
        'agency.bankAccountInfo',
        'agency.language',
        'agency.infoDetail',
      ])
      .addSelect([
        'agencyUser.id',
        'agencyUser.email',
        'agencyUser.phoneNumber',
        'agencyUser.avatar',
      ]);

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, options, totalItems);
  }
}
