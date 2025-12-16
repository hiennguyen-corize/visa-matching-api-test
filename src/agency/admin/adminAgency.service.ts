import { MailService } from 'src/mails/mail.service';
import { NotificationsService } from 'src/notifications/notifications.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Agency } from 'src/agency/entities/agency.entity';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { Region } from 'src/geoLocations/entities/region.entity';
import { paginateItems } from 'src/utils/paginate.util';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { Repository } from 'typeorm';
import { agencyErrorMessages } from '../agency.error';
import { GetAgencyServicesQueryDto } from './dto/getAgencyServiceQuery.dto';
import { GetAgencyServicesResponseDto } from './dto/getAgencyServiceResponse.dto';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';
import { CreateNotificationDto } from 'src/notifications/dto/CreateNotification.dto';
import { linksForMail, mailContent, subjectMail } from 'src/config/mail.config';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { agencyNotificationMessages } from 'src/agency/types/agencyNotificationMessage';

@Injectable()
export class AdminAgencyService {
  constructor(
    @InjectRepository(Agency)
    private readonly agencyRepo: Repository<Agency>,
    @InjectRepository(Service)
    private readonly serviceRepo: Repository<Service>,

    private readonly notificationsService: NotificationsService,
    private readonly mailService: MailService,
  ) {}

  async getAgencyServices(
    agencyId: number,
    queries: GetAgencyServicesQueryDto,
  ): Promise<GetAgencyServicesResponseDto> {
    const { limit, page } = queries;

    const agency = await this.agencyRepo.findOne({ where: { id: agencyId } });
    if (!agency) {
      throw new NotFoundException(agencyErrorMessages.AGENCY_NOT_FOUND);
    }

    const avgRatingSubQuery = (subQuery) =>
      subQuery
        .select('AVG(rating.star)', 'rating')
        .from('visa_application', 'va')
        .leftJoin('va.consultationRequest', 'cr')
        .leftJoin('cr.rating', 'rating')
        .where('va.serviceIds @> ARRAY[service.id]::int[]');

    const totalReviewsSubQuery = (subQuery) =>
      subQuery
        .select('COUNT(rating.id)', 'total_reviews')
        .from('visa_application', 'va')
        .leftJoin('va.consultationRequest', 'cr')
        .leftJoin('cr.rating', 'rating')
        .where('va.serviceIds @> ARRAY[service.id]::int[]');

    const queryBuilder = this.serviceRepo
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
      .addSelect(avgRatingSubQuery, 'service_avg_rating')
      .addSelect(totalReviewsSubQuery, 'service_total_reviews')
      .where('agency.id = :agencyId', { agencyId });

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

  async approveAgency(agencyId: number): Promise<void> {
    const agency = await this.agencyRepo.findOne({
      where: { id: agencyId },
      relations: ['user'],
    });

    if (!agency) {
      throw new NotFoundException(agencyErrorMessages.AGENCY_NOT_FOUND);
    }

    if (!agency.isVerified) {
      const mailData: SendDynamicMailRequestDto = {
        to: agency.user.email,
        content: mailContent.approveAgency,
        viewLink: `${linksForMail.requestApproveAgency}${agency.user.id}`,
        subject: subjectMail.approveAgency,
      };

      const notificationData: CreateNotificationDto = {
        authorId: null,
        receiverId: agency.user.id,
        title: agencyNotificationMessages.approveAgency.title,
        content: agencyNotificationMessages.approveAgency.content,
        status: NotificationStatusType.SUCCESS,
      };

      await this.notificationsService.create(notificationData);
      await this.mailService.sendDynamicMail(mailData);
    }

    await this.agencyRepo.update(agency.id, {
      isVerified: !agency.isVerified,
    });
  }
}
