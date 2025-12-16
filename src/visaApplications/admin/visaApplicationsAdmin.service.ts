import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { VisaApplication } from '../entities/visaApplication.entity';
import { Repository } from 'typeorm';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';
import { paginateItems } from 'src/utils/paginate.util';
import { Pagination } from 'nestjs-typeorm-paginate';

@Injectable()
export class VisaApplicationAdminService {
  constructor(
    @InjectRepository(VisaApplication)
    private readonly visaApplicationRepository: Repository<VisaApplication>,
  ) {}

  async getAllVisaApplications(
    options: PaginateRequestDto,
  ): Promise<Pagination<VisaApplication>> {
    const queryBuilder = await this.visaApplicationRepository
      .createQueryBuilder('visaApplication')
      .leftJoinAndSelect('visaApplication.user', 'user')
      .leftJoin('visaApplication.consultationRequest', 'consultationRequest')
      .leftJoin('consultationRequest.agency', 'agency')
      .select([
        'visaApplication.id',
        'visaApplication.infoApplication',
        'visaApplication.status',
        'visaApplication.serviceIds',
      ])
      .addSelect([
        'user.email',
        'user.fullName',
        'user.phoneNumber',
        'user.avatar',
      ])
      .addSelect(['consultationRequest'])
      .addSelect(['agency']);

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, options, totalItems);
  }
}
