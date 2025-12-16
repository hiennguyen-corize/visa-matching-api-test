import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Service } from '../entities/visaService.entity';
import { Repository } from 'typeorm';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';
import { Pagination } from 'nestjs-typeorm-paginate';
import { paginateItems } from 'src/utils/paginate.util';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { Region } from 'src/geoLocations/entities/region.entity';

@Injectable()
export class VisaServiceAdminService {
  constructor(
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
  ) {}

  async getAllServices(
    options: PaginateRequestDto,
  ): Promise<Pagination<Service>> {
    const queryBuilder = this.serviceRepository
      .createQueryBuilder('service')
      .select([
        'service.id',
        'service.name',
        'service.requirement',
        'service.price',
        'service.processing',
        'service.isPublic',
        'service.description',
      ])
      .leftJoin('service.visaType', 'visaType')
      .leftJoin('service.agency', 'agency')
      .leftJoin('agency.user', 'user')
      .leftJoin('service.file', 'file')
      .leftJoinAndMapOne(
        'service.prefecture',
        Prefecture,
        'prefecture',
        'prefecture.id = service.prefectureId',
      )
      .leftJoinAndMapOne(
        'service.region',
        Region,
        'region',
        'region.id = prefecture.regionId',
      )
      .addSelect(['agency.id', 'agency.company'])
      .addSelect(['user.id', 'user.avatar', 'user.fullName'])
      .addSelect(['visaType.id', 'visaType.name'])
      .addSelect(['file.id', 'file.url', 'file.originalName']);

    const total = await queryBuilder.getCount();

    return paginateItems(queryBuilder, options, total);
  }
}
