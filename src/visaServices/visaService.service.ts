import { Service } from './entities/visaService.entity';
import { FindManyOptions, FindOneOptions, In, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateVisaServiceRequestDto } from './dto/createVisaServiceRequest.dto';
import { VisaTypesService } from 'src/visaTypes/visaTypes.service';
import { GeoLocationService } from 'src/geoLocations/geoLocation.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { visaServiceError } from './visaService.error';
import { GetAllVisaServiceRequestDto } from './dto/getAllVisaServiceRequest.dto';
import { User } from 'src/users/entities/user.entity';
import { UsersService } from 'src/users/user.service';
import { UserRole } from 'src/users/types/user.type';
import { AgencyService } from 'src/agency/agency.service';
import { paginateItems } from 'src/utils/paginate.util';
import { Pagination } from 'nestjs-typeorm-paginate';
import { Region } from 'src/geoLocations/entities/region.entity';
import { successMessage } from 'src/utils/common';
import { NullableType } from 'src/utils/nullable.type';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { VisaServiceSearchHelper } from './helpers/visaServiceSearch.helper';
import { UpdateVisaServiceRequestDto } from './dto/updateVisaServiceRequest.dto';
import { VisaServiceValidateHelper } from './helpers/serviceValidate.helper';
import { StorageService } from 'src/storages/storage.service';
import { Agency } from 'src/agency/entities/agency.entity';

export class VisaService {
  constructor(
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
    @InjectRepository(Prefecture)
    private readonly prefectureRepository: Repository<Prefecture>,
    @InjectRepository(Region)
    private readonly regionRepository: Repository<Region>,
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,
    private readonly visaTypesService: VisaTypesService,
    private readonly geoLocationService: GeoLocationService,
    private readonly userService: UsersService,
    private readonly agencyService: AgencyService,
    private readonly visaServiceSearchHelper: VisaServiceSearchHelper,
    private readonly visaServiceValidateHelper: VisaServiceValidateHelper,
    private readonly storageService: StorageService,
  ) {}

  async findOne(
    conditions: FindOneOptions<Service>,
  ): Promise<NullableType<Service>> {
    return this.serviceRepository.findOne(conditions);
  }

  async findByAgencyId(agencyId: number): Promise<Service[]> {
    return this.serviceRepository.find({
      where: { agency: { id: agencyId } },
      select: ['id'],
    });
  }

  async findByIds(
    ids: number[],
    options?: Omit<FindManyOptions<Service>, 'where'>,
  ): Promise<Service[]> {
    if (!ids || ids.length === 0) {
      return [];
    }

    const uniqueIds = [...new Set(ids)];

    const services = await this.serviceRepository.find({
      where: { id: In(uniqueIds) },
      ...options,
    });

    if (services.length < uniqueIds.length) {
      throw new NotFoundException(visaServiceError.SERVICE_NOT_FOUND);
    }

    return services;
  }

  async findAll(
    user: Pick<User, 'id' | 'role'> | undefined,
    payload: GetAllVisaServiceRequestDto,
  ): Promise<Pagination<Service & { rating: number; totalReviews: number }>> {
    const {
      limit,
      page,
      keySearch,
      minPrice,
      maxPrice,
      arrivalDate,
      visaTypeId,
      isOwner,
    } = payload;

    let queryBuilder = this.serviceRepository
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
      .addSelect(['file.id', 'file.url', 'file.originalName'])
      .addSelect((subQuery) => {
        return subQuery
          .select('AVG(rating.star)', 'rating')
          .from('visa_application', 'va')
          .leftJoin('va.consultationRequest', 'cr')
          .leftJoin('cr.rating', 'rating')
          .where('va.serviceIds @> ARRAY[service.id]::int[]');
      }, 'service_avg_rating')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(rating.id)', 'total_reviews')
          .from('visa_application', 'va')
          .leftJoin('va.consultationRequest', 'cr')
          .leftJoin('cr.rating', 'rating')
          .where('va.serviceIds @> ARRAY[service.id]::int[]');
      }, 'service_total_reviews');

    if (user?.role === UserRole.AGENCY && isOwner) {
      const agency = await this.agencyService.findOne({
        where: { user: { id: user.id } },
      });

      queryBuilder.where('agency.id = :agencyId', { agencyId: agency.id });
    } else {
      queryBuilder.where('service.isPublic = :isPublic', { isPublic: true });
    }

    const serviceIds = await this.visaServiceSearchHelper.getServiceIds(
      this.serviceRepository,
      this.agencyRepository,
      this.regionRepository,
      this.prefectureRepository,
      keySearch,
    );

    if (serviceIds.length === 0 && keySearch) {
      const emptyPagination = await paginateItems(
        queryBuilder.where('1=0'),
        { limit, page },
        0,
      );
      return {
        ...emptyPagination,
        items: [],
      } as Pagination<Service & { rating: number; totalReviews: number }>;
    }

    if (serviceIds.length && keySearch) {
      queryBuilder.andWhere('service.id IN (:...serviceIds)', {
        serviceIds,
      });
    }

    if (visaTypeId) {
      queryBuilder.andWhere('service.visaTypeId = :visaTypeId', { visaTypeId });
    }

    queryBuilder = await this.visaServiceSearchHelper.searchVisaServiceByPrice(
      queryBuilder,
      minPrice,
      maxPrice,
    );

    queryBuilder = await this.visaServiceSearchHelper.handleSearchByProcessing(
      arrivalDate,
      queryBuilder,
    );

    const total = await queryBuilder.getCount();

    const paginated = await paginateItems(queryBuilder, { limit, page }, total);
    const rawRatings = await queryBuilder.getRawMany();

    const itemsWithRating = paginated.items.map((service, index) => {
      const { service_avg_rating, service_total_reviews } =
        rawRatings[index] || {};

      const rating = service_avg_rating
        ? Number(Number(service_avg_rating).toFixed(2))
        : 0;

      const totalReviews = service_total_reviews
        ? Number(service_total_reviews)
        : 0;

      return {
        ...service,
        rating,
        totalReviews,
      };
    });

    return {
      ...paginated,
      items: itemsWithRating,
    };
  }

  async create(
    id: User['id'],
    payload: CreateVisaServiceRequestDto,
  ): Promise<{ message: string }> {
    const { visaTypeId, prefectureId, fileId, ...rest } = payload;

    const agency = await this.agencyRepository.findOne({
      where: { user: { id } },
    });

    if (!agency.isVerified) {
      throw new ForbiddenException(visaServiceError.AGENCY_NOT_VERIFIED);
    }

    // TODO: Check template of visa
    const [visaType, prefecture, user, file] = await Promise.all([
      this.visaTypesService.findOne({
        where: { id: visaTypeId },
      }),
      this.geoLocationService.findOnePrefecture({
        where: { id: prefectureId },
      }),
      this.userService.findOne({
        where: { id },
        relations: { agency: true },
      }),
      this.storageService.findById(fileId),
    ]);

    if (!visaType) {
      throw new NotFoundException(visaServiceError.VISA_TYPE_NOT_FOUND);
    }

    if (!prefecture) {
      throw new NotFoundException(visaServiceError.PREFECTURE_NOT_FOUND);
    }

    if (!file) {
      throw new NotFoundException(visaServiceError.FILE_NOT_FOUND);
    }

    const newService = this.serviceRepository.create({
      ...rest,
      prefectureId: prefecture.id,
      visaType: { id: visaType.id },
      agency: { id: user.agency.id },
      file: { id: file.id },
    });

    await this.serviceRepository.save(newService);

    return successMessage;
  }

  async delete(id: Service['id'], req): Promise<void> {
    const userId = req.user.id;

    const [visaService, agency] = await Promise.all([
      this.findById(req, id),
      this.agencyService.findOne({
        where: { user: { id: userId } },
      }),
    ]);

    if (visaService.agency.id !== agency.id) {
      throw new ForbiddenException(visaServiceError.YOU_DO_NOT_HAVE_PERMISSION);
    }

    await this.serviceRepository.softDelete(id);
  }

  async findById(
    req,
    id: Service['id'],
  ): Promise<Service & { rating: number; totalReviews: number }> {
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
        'service.createdAt',
        'service.updatedAt',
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
      .addSelect(['file.id', 'file.url', 'file.originalName'])
      .addSelect([
        'agency.id',
        'agency.company',
        'agency.businessNumber',
        'agency.address',
        'agency.bankAccountInfo',
        'agency.description',
        'agency.infoDetail',
        'agency.language',
      ])
      .addSelect([
        'user.id',
        'user.email',
        'user.phoneNumber',
        'user.fullName',
        'user.avatar',
      ])
      .addSelect(['visaType.id', 'visaType.name'])
      .addSelect((subQuery) => {
        return subQuery
          .select('AVG(rating.star)', 'rating')
          .from('visa_application', 'va')
          .leftJoin('va.consultationRequest', 'cr')
          .leftJoin('cr.rating', 'rating')
          .where('va.serviceIds @> ARRAY[:id]::int[]')
          .andWhere('va.deletedAt IS NULL')
          .andWhere('rating.deletedAt IS NULL');
      }, 'service_avg_rating')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(rating.id)', 'total_reviews')
          .from('visa_application', 'va')
          .leftJoin('va.consultationRequest', 'cr')
          .leftJoin('cr.rating', 'rating')
          .where('va.serviceIds @> ARRAY[:id]::int[]')
          .andWhere('va.deletedAt IS NULL')
          .andWhere('rating.deletedAt IS NULL');
      }, 'service_total_reviews')

      .setParameter('id', id)
      .where('service.id = :id', { id });

    const rawAndEntity = await queryBuilder.getRawAndEntities();
    const service = rawAndEntity.entities[0];
    const raw = rawAndEntity.raw[0];

    if (!service) {
      throw new NotFoundException(visaServiceError.VISA_SERVICE_NOT_FOUND);
    }

    if (!service.isPublic) {
      const user = await this.userService.findById(req.user?.id);
      const isAgency = user.role === UserRole.AGENCY;

      if (!user || !isAgency || req.user.id !== service.agency.user.id) {
        throw new ForbiddenException(
          visaServiceError.YOU_DO_NOT_HAVE_PERMISSION,
        );
      }
    }

    if (service.file) {
      const thumbnailUrlExpiryInSeconds = 60 * 60 * 2;

      service.file.url = await this.storageService.generateSignedUrlForFile(
        service.file.url,
        true,
        thumbnailUrlExpiryInSeconds,
      );
    }

    const rating = raw?.service_rating_info_rating
      ? Number(Number(raw.service_rating_info_rating).toFixed(2))
      : 0;

    const totalReviews = raw?.service_rating_info_total_reviews
      ? Number(raw.service_rating_info_total_reviews)
      : 0;

    return {
      ...service,
      rating,
      totalReviews,
    };
  }

  async update(
    id: Service['id'],
    payload: UpdateVisaServiceRequestDto,
    userId: User['id'],
  ): Promise<void> {
    const { visaTypeId, prefectureId, fileId } = payload;

    const [service, agency] = await Promise.all([
      this.visaServiceValidateHelper.validateExistingService(id),
      this.agencyService.findOne({
        where: { user: { id: userId } },
      }),
      this.visaServiceValidateHelper.validateExistingVisaType(visaTypeId),
      this.visaServiceValidateHelper.validateExistingPrefecture(prefectureId),
      this.visaServiceValidateHelper.validateExistingFile(fileId),
    ]);

    if (service.agency.id !== agency.id) {
      throw new ForbiddenException(visaServiceError.YOU_DO_NOT_HAVE_PERMISSION);
    }

    await this.serviceRepository.save({
      id,
      ...payload,
      file: { id: fileId },
    });
  }
}
