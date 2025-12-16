import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserRole } from 'src/users/types/user.type';
import { DataSource, FindOneOptions, Repository } from 'typeorm';
import { GetAllAgenciesDto } from './dto/getAllAgencies.dto';
import { paginateItems } from 'src/utils/paginate.util';
import { Sort } from './types/sortAgency';
import { Agency } from './entities/agency.entity';
import { agencyErrorMessages } from './agency.error';
import { instanceToPlain } from 'class-transformer';
import { NullableType } from 'src/utils/nullable.type';
import { UpdateAgencyRequestDto } from './dto/updateAgencyRequest.dto';
import { User } from 'src/users/entities/user.entity';
import { UsersService } from 'src/users/user.service';
import { successMessage } from 'src/utils/common';
import { GetReportOverviewDto } from './dto/getReportOverview.dto';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import {
  GetReportOverviewHelperResponse,
  GetReportOverviewResponse,
} from './dto/getReportOverviewResponse.dto';
import { AgencyHelper } from './helper/agency.helper';
import { GetReportOverviewHelperDto } from './dto/getReportOverviewHelper.dto';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { Rating } from 'src/ratings/entities/rating.entity';
import Stripe from 'stripe';
import { GetAccountConnectAgencyDto } from './dto/getAccountConnectAgency.dto';
import {
  CONFIG_ACCOUNT_LINK,
  CONFIG_STRIPE_CONNECT,
  TYPE_ACCOUNT,
} from 'src/config/stripe.config';
import { createTransaction } from 'src/utils/typeormTransaction';
import { MONTH_OF_YEAR } from 'src/utils/getDate';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { PHONE_NUMBER_REGEX } from 'src/common/regex/regex';
import { Supporter } from 'src/supporter/entities/supporter.entity';
import { Pagination } from 'nestjs-typeorm-paginate';
import { GetAllSupporterDto } from './dto/getAllSuppoter.dto';
import { SupporterQueryHelper } from './agency.helper';

@Injectable()
export class AgencyService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  constructor(
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,
    @InjectRepository(VisaApplication)
    private readonly visaApplicationRepository: Repository<VisaApplication>,
    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepository: Repository<ConsultationRequest>,
    @InjectRepository(Rating)
    private readonly ratingRepository: Repository<Rating>,
    private readonly agencyHelper: AgencyHelper,
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
    private readonly userService: UsersService,
    private readonly dataSource: DataSource,
    @InjectRepository(PaymentService)
    private readonly paymentServiceRepository: Repository<PaymentService>,
    @InjectRepository(Supporter)
    private readonly supporterRepository: Repository<Supporter>,
  ) {}

  async findOne(
    conditions: FindOneOptions<Agency>,
  ): Promise<NullableType<Agency>> {
    return this.agencyRepository.findOne(conditions);
  }

  async findAll(options: GetAllAgenciesDto) {
    const { sort, searchName } = options;

    let queryBuilder = this.agencyRepository
      .createQueryBuilder('agency')
      .leftJoinAndSelect('agency.user', 'user')
      .leftJoin('agency.consultationRequests', 'consultationRequest')
      .leftJoin('consultationRequest.rating', 'rating')
      .addSelect('AVG(rating.star)', 'agency_avg_rating')
      .addSelect('COUNT(rating.id)', 'agency_total_reviews')
      .where('user.role = :role', { role: UserRole.AGENCY })
      .andWhere('user.isActive = :isActive', { isActive: true })
      .andWhere('user.deletedAt IS NULL')
      .andWhere('agency.isVerified = :isVerified', { isVerified: true });

    if (sort === Sort.TIME_ASC || sort === Sort.TIME_DESC) {
      const order = sort === Sort.TIME_ASC ? 'ASC' : 'DESC';
      queryBuilder = queryBuilder.orderBy('user.createdAt', `${order}`);
    }

    if (searchName) {
      queryBuilder.andWhere('LOWER(user.userName) LIKE LOWER(:userName)', {
        userName: `%${searchName}%`,
      });
    }

    queryBuilder.groupBy('agency.id').addGroupBy('user.id');

    const totalItems = await queryBuilder.getCount();
    const listAgencies = await paginateItems(queryBuilder, options, totalItems);
    const rawRatings = await queryBuilder.getRawMany();

    const agenciesWithRating = listAgencies.items.map((agency, index) => {
      const { agency_avg_rating, agency_total_reviews } =
        rawRatings[index] || {};

      const rating = agency_avg_rating
        ? Number(Number(agency_avg_rating).toFixed(2))
        : 0;

      const totalReviews = agency_total_reviews
        ? Number(agency_total_reviews)
        : 0;

      return {
        ...agency,
        rating,
        totalReviews,
      };
    });

    return instanceToPlain({
      ...listAgencies,
      items: agenciesWithRating,
    });
  }

  async findAllSupporter(
    id: User['id'],
    payload: GetAllSupporterDto,
  ): Promise<Pagination<Supporter>> {
    const { page, limit, sortBy, sortOrder, search } = payload;

    const agency = await this.agencyRepository.findOne({
      where: { user: { id } },
    });

    const qb = this.supporterRepository
      .createQueryBuilder('supporter')
      .where('supporter.agency_id = :agencyId', { agencyId: agency.id })
      .leftJoinAndMapMany(
        'supporter.consultationSupporters',
        'supporter.consultationSupporters',
        'consultationSupporters',
      )
      .leftJoinAndMapOne(
        'consultationSupporters.consultationRequest',
        'consultationSupporters.consultationRequest',
        'consultationRequest',
      )
      .leftJoin('supporter.user', 'user')
      .leftJoin('supporter.agency', 'agency')
      .leftJoin('agency.user', 'agencyUser')
      .select([
        'supporter.id',
        'supporter.company',
        'supporter.address',
        'supporter.infoDetail',
        'supporter.status',
        'supporter.activeDate',
        'supporter.createdAt',
        'supporter.updatedAt',
      ])
      .addSelect([
        'user.id',
        'user.email',
        'user.phoneNumber',
        'user.avatar',
        'user.fullName',
        'user.userName',
      ])
      .addSelect([
        'agency.id',
        'agency.company',
        'agency.businessNumber',
        'agency.address',
        'agency.language',
        'agency.infoDetail',
      ])
      .addSelect([
        'agencyUser.id',
        'agencyUser.email',
        'agencyUser.phoneNumber',
        'agencyUser.avatar',
        'agencyUser.userName',
        'agencyUser.fullName',
      ])
      .addSelect([
        'consultationSupporters.id',
        'consultationRequest.id',
        'consultationRequest.status',
        'consultationRequest.createdAt',
      ]);

    new SupporterQueryHelper(qb)
      .applySearch(search)
      .applySort(sortOrder, sortBy);

    qb.skip((page - 1) * limit).take(limit);

    const totalItems = await qb.getCount();

    return paginateItems(qb, { limit, page }, totalItems);
  }

  async getAgencyById(id: number) {
    const avgRatingSubQuery = this.ratingRepository
      .createQueryBuilder('r')
      .select('AVG(r.star)', 'averageRating')
      .where('r.agency_id = :agencyId', { agencyId: id });

    const totalReviewSubQuery = this.ratingRepository
      .createQueryBuilder('r')
      .select('COUNT(r.id)', 'totalReviews')
      .where('r.agency_id = :agencyId', { agencyId: id });

    const agencyQuery = await this.agencyRepository
      .createQueryBuilder('agency')
      .leftJoinAndSelect('agency.user', 'user')
      .addSelect(`(${avgRatingSubQuery.getQuery()})`, 'agency_averageRating')
      .addSelect(`(${totalReviewSubQuery.getQuery()})`, 'agency_totalReviews')
      .where('agency.id = :id', { id })
      .andWhere('user.isActive = :isActive', { isActive: true })
      .setParameters({
        ...avgRatingSubQuery.getParameters(),
        ...totalReviewSubQuery.getParameters(),
      })
      .getRawAndEntities();

    const agency = agencyQuery.entities[0];

    if (!agency || !agency.user) {
      throw new NotFoundException(agencyErrorMessages.AGENCY_NOT_FOUND);
    }

    const raw = agencyQuery.raw[0];

    const { agency_averageRating, agency_totalReviews } = raw || {};

    const rating =
      agency_averageRating != null
        ? Math.round(parseFloat(agency_averageRating) * 100) / 100
        : 0;

    const totalReviews =
      agency_totalReviews != null ? parseInt(agency_totalReviews, 10) : 0;

    return instanceToPlain({
      ...agency,
      rating,
      totalReviews,
    });
  }

  async update(
    id: User['id'],
    payload: UpdateAgencyRequestDto,
  ): Promise<{ message: string }> {
    const { user, ...agencyPayload } = payload;

    const existingUser = await this.userService.findOne({
      where: { id },
      relations: { agency: true },
    });

    if (user?.phoneNumber) {
      const isValidPhoneNumber = PHONE_NUMBER_REGEX.test(user.phoneNumber);

      if (!isValidPhoneNumber) {
        throw new BadRequestException(agencyErrorMessages.INVALID_PHONE_NUMBER);
      }

      const existingPhoneNumber = await this.userService.findOne({
        where: { phoneNumber: user.phoneNumber },
        relations: { agency: true },
      });

      if (existingPhoneNumber && existingPhoneNumber.id !== id) {
        throw new BadRequestException(agencyErrorMessages.PHONE_NUMBER_EXIST);
      }
    }

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager
        .getRepository(Agency)
        .update(existingUser.agency.id, agencyPayload);

      if (user && Object.keys(user).length > 0) {
        await queryBuilder.manager
          .getRepository(User)
          .update(existingUser.id, user);
      }
    });

    return successMessage;
  }

  async findByIds(ids: number[]): Promise<Agency[]> {
    if (!ids || ids.length === 0) {
      return [];
    }

    return this.agencyRepository
      .createQueryBuilder('agency')
      .leftJoinAndSelect('agency.user', 'user')
      .where('agency.id IN (:...ids)', { ids })
      .andWhere('user.isActive = true')
      .select(['agency'])
      .addSelect([
        'user.id',
        'user.createdAt',
        'user.updatedAt',
        'user.deletedAt',
        'user.email',
        'user.userName',
        'user.fullName',
        'user.phoneNumber',
        'user.role',
        'user.avatar',
        'user.isBusiness',
      ])
      .getMany();
  }

  async reportOverview(
    options: GetReportOverviewDto,
    userId: number,
  ): Promise<GetReportOverviewResponse[]> {
    const { year } = options;

    const user = await this.userService.findOne({
      where: { id: userId },
      loadEagerRelations: false,
      relations: { agency: true },
    });

    const agencyId = user.agency.id;

    const promiseReport: Promise<GetReportOverviewResponse>[] =
      MONTH_OF_YEAR.map(async (month) => {
        const helperOptions: GetReportOverviewHelperDto = {
          month,
          year,
          agencyId,
        };

        const {
          totalConsultationRequest,
          totalConsultationRequestCanceled,
          consultationRequestIds,
        } = await this.agencyHelper.totalConsultationRequest(
          this.consultationRequestRepository,
          helperOptions,
        );

        const {
          totalVisaApplication,
          totalVisaApplicationApproved,
          totalVisaApplicationFailed,
        } = await this.agencyHelper.totalVisaApplication(
          this.visaApplicationRepository,
          helperOptions,
          consultationRequestIds,
        );

        const { totalRevenue, totalRevenueHold, totalRevenuePending } =
          await this.agencyHelper.totalRevenue(
            this.paymentServiceRepository,
            helperOptions,
            user,
          );

        const resultReport: GetReportOverviewHelperResponse = {
          totalConsultationRequest,
          totalVisaApplication,
          totalVisaApplicationApproved,
          totalVisaApplicationFailed,
          totalConsultationRequestCanceled,
          totalRevenue,
          totalRevenueHold,
          totalRevenuePending,
        };

        const result: GetReportOverviewResponse = {
          month,
          data: resultReport,
        };

        return result;
      });

    return Promise.all(promiseReport);
  }

  async findPublicServicesByAgencyId(agencyId: number): Promise<Service[]> {
    return this.serviceRepository.find({
      where: { agency: { id: agencyId }, isPublic: true },
      select: ['id', 'price', 'name', 'isPublic', 'processing'],
    });
  }

  async connectAccountStripe(
    userId: number,
  ): Promise<GetAccountConnectAgencyDto> {
    if (process.env.NODE_ENV === 'test') {
      return;
    }

    const agency = await this.agencyRepository.findOne({
      where: { user: { id: userId } },
    });

    if (!agency) {
      throw new NotFoundException(agencyErrorMessages.AGENCY_NOT_FOUND);
    }

    const existingStripeAccountId = agency.bankAccountInfo;

    if (existingStripeAccountId) {
      const stripeAccount = await this.stripe.accounts.retrieve(
        existingStripeAccountId,
      );
      if (
        stripeAccount &&
        (!stripeAccount.details_submitted || !stripeAccount.payouts_enabled)
      ) {
        const accountLink = await this.stripe.accountLinks.create({
          ...CONFIG_ACCOUNT_LINK,
          account: existingStripeAccountId,
        });

        return {
          url: accountLink.url,
          accountId: existingStripeAccountId,
        };
      } else {
        throw new ConflictException(
          agencyErrorMessages.CONNECTED_STRIPE_ACCOUNT,
        );
      }
    }

    const newAccount = await this.stripe.accounts.create({
      type: TYPE_ACCOUNT,
    });

    agency.bankAccountInfo = newAccount.id;
    await this.agencyRepository.save(agency);

    const newAccountLink = await this.stripe.accountLinks.create({
      ...CONFIG_ACCOUNT_LINK,
      account: newAccount.id,
    });

    return {
      url: newAccountLink.url,
      accountId: newAccount.id,
    };
  }

  async createAccountSession(userId: number) {
    if (process.env.NODE_ENV === 'test') {
      return;
    }

    const agency = await this.agencyRepository.findOne({
      where: { user: { id: userId } },
    });

    if (!agency) {
      throw new NotFoundException(agencyErrorMessages.AGENCY_NOT_FOUND);
    }

    const existingStripeAccountId = agency.bankAccountInfo;
    if (!existingStripeAccountId) {
      const account = await this.stripe.accounts.create({
        type: TYPE_ACCOUNT,
      });
      agency.bankAccountInfo = account.id;
      await this.agencyRepository.save(agency);
      const accountSession = await this.stripe.accountSessions.create({
        ...CONFIG_STRIPE_CONNECT,
        account: account.id,
      });
      return {
        client_secret: accountSession.client_secret,
      };
    }

    const accountSession = await this.stripe.accountSessions.create({
      ...CONFIG_STRIPE_CONNECT,
      account: existingStripeAccountId,
    });

    return {
      client_secret: accountSession.client_secret,
    };
  }

  async findByUserId(id: User['id']): Promise<Agency> {
    const agency = await this.agencyRepository.findOne({
      where: { user: { id } },
      relations: ['user'],
    });

    if (!agency || !agency.user) {
      throw new NotFoundException(agencyErrorMessages.AGENCY_NOT_FOUND);
    }

    return agency;
  }
}
