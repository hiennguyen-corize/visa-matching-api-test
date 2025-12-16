import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Rating } from './entities/rating.entity';
import { DataSource, Repository } from 'typeorm';
import { Agency } from 'src/agency/entities/agency.entity';
import { Pagination } from 'nestjs-typeorm-paginate';
import { paginateItems } from 'src/utils/paginate.util';
import { GetAllRatingQueryDto } from 'src/agency/dto/getAgencyRatingsQuery.dto';
import { CreateRatingRequestDto } from './dto/createRatingRequest.dto';
import { User } from 'src/users/entities/user.entity';
import { RatingHelper } from './helper/rating.helper';
import { ratingError } from './rating.error';
import { normalizeString } from 'src/utils/normalize';
import { UpdateRatingRequestDto } from './dto/updateRatingRequest.dto';
import { UserRole } from 'src/users/types/user.type';
import { UsersService } from 'src/users/user.service';
import { Reply } from './dto/getAllRatingResponse.dto';
import { getSystemMail, successMessage } from 'src/utils/common';
import { MailService } from 'src/mails/mail.service';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';
import {
  formatMailContent,
  mailContent,
  subjectMail,
} from 'src/config/mail.config';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { omit } from 'lodash';
import { ratingNotificationMessages } from './types/ratingNotifications';
import { createTransaction } from 'src/utils/typeormTransaction';
import { Notification } from 'src/notifications/entities/notification.entity';
import { CreateNotificationRequestDto } from 'src/notifications/dto/createNotificationRequest.dto';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(Rating)
    private ratingRepository: Repository<Rating>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private readonly userService: UsersService,
    private readonly mailService: MailService,
    private readonly dataSource: DataSource,

    private readonly ratingHelper: RatingHelper,
    private readonly systemAdminService: SystemAdminService,
  ) {}

  async getAllRatingByAgency(
    id: Agency['id'],
    query: GetAllRatingQueryDto,
  ): Promise<Pagination<Rating>> {
    const { limit, page } = query;

    const queryBuilder = await this.ratingRepository
      .createQueryBuilder('rating')
      .leftJoinAndSelect('rating.agency', 'agency')
      .leftJoinAndSelect('agency.user', 'userAgency')
      .leftJoinAndSelect('rating.user', 'user')
      .leftJoinAndSelect('rating.consultationRequest', 'consultationRequest')
      .where('rating.agency_id = :id', { id })
      .select([
        'rating.id',
        'rating.comment',
        'rating.star',
        'rating.createdAt',
        'rating.reply',
      ])
      .addSelect(['agency.id'])
      .addSelect([
        'user.id',
        'user.email',
        'user.avatar',
        'user.fullName',
        'user.userName',
      ])
      .addSelect([
        'userAgency.id',
        'userAgency.email',
        'userAgency.fullName',
        'userAgency.userName',
        'userAgency.phoneNumber',
        'userAgency.avatar',
      ])
      .addSelect([
        'consultationRequest.id',
        'consultationRequest.fullName',
        'consultationRequest.location',
      ])
      .orderBy('rating.createdAt', 'DESC');

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async getAllRatingByUser(
    id: User['id'],
    query: GetAllRatingQueryDto,
  ): Promise<Pagination<Rating>> {
    const { limit, page } = query;

    const queryBuilder = this.ratingRepository
      .createQueryBuilder('rating')
      .leftJoinAndSelect('rating.agency', 'agency')
      .leftJoinAndSelect('agency.user', 'userAgency')
      .leftJoinAndSelect('rating.user', 'user')
      .leftJoinAndSelect('rating.consultationRequest', 'consultationRequest')
      .where('rating.user_id = :id', { id })
      .select([
        'rating.id',
        'rating.comment',
        'rating.star',
        'rating.createdAt',
        'rating.reply',
      ])
      .addSelect([
        'user.id',
        'user.email',
        'user.avatar',
        'user.fullName',
        'user.userName',
      ])
      .addSelect([
        'userAgency.id',
        'userAgency.email',
        'userAgency.fullName',
        'userAgency.userName',
        'userAgency.phoneNumber',
        'userAgency.avatar',
      ])
      .addSelect(['agency.id'])
      .addSelect([
        'consultationRequest.id',
        'consultationRequest.fullName',
        'consultationRequest.location',
      ])
      .orderBy('rating.createdAt', 'DESC');

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async getAllRating(query: GetAllRatingQueryDto): Promise<Pagination<Rating>> {
    const { limit, page } = query;

    const queryBuilder = this.ratingRepository
      .createQueryBuilder('rating')
      .leftJoinAndSelect('rating.agency', 'agency')
      .leftJoinAndSelect('rating.user', 'user')
      .leftJoinAndSelect('agency.user', 'userAgency')
      .leftJoinAndSelect('rating.consultationRequest', 'consultationRequest')
      .select([
        'rating.id',
        'rating.comment',
        'rating.star',
        'rating.createdAt',
        'rating.isPublic',
        'rating.reply',
      ])
      .addSelect([
        'user.id',
        'user.email',
        'user.fullName',
        'user.userName',
        'user.avatar',
      ])
      .addSelect([
        'userAgency.id',
        'userAgency.email',
        'userAgency.fullName',
        'userAgency.userName',
        'userAgency.phoneNumber',
        'userAgency.avatar',
      ])
      .addSelect(['agency.id'])
      .addSelect([
        'consultationRequest.id',
        'consultationRequest.fullName',
        'consultationRequest.location',
      ])
      .where('rating.is_public = :isPublic', { isPublic: true })
      .orderBy('rating.createdAt', 'DESC');

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async create(
    id: User['id'],
    payload: CreateRatingRequestDto,
  ): Promise<Rating> {
    const { agencyId, consultationRequestId, star, comment } = payload;
    
    // Validate star rating (must be between 1 and 5)
    if (!star || star < 1 || star > 5 || !Number.isInteger(star)) {
      throw new BadRequestException(
        'Star rating must be an integer between 1 and 5',
      );
    }

    // Validate comment length (max 1000 characters, min 10)
    const trimmedComment = comment?.trim() || '';
    if (trimmedComment.length < 10) {
      throw new BadRequestException(
        'Comment must be at least 10 characters long',
      );
    }
    if (trimmedComment.length > 1000) {
      throw new BadRequestException(
        'Comment must not exceed 1000 characters',
      );
    }

    const userAgency = await this.userRepository.findOne({
      where: { agency: { id: agencyId } },
      relations: ['agency'],
    });

    const user = await this.userRepository.findOne({
      where: { id },
    });

    const [existingRating] = await Promise.all([
      this.ratingRepository.findOne({
        where: {
          agency: { id: agencyId },
          user: { id },
          consultationRequest: { id: consultationRequestId },
        },
      }),
      this.ratingHelper.validateConsultationRequest(
        consultationRequestId,
        agencyId,
      ),
    ]);

    if (existingRating) {
      throw new BadRequestException(ratingError.YOU_ALREADY_RATED_THIS_AGENCY);
    }

    // Update consultation request status
    await this.ratingHelper.updateConsultationRequestStatus(
      consultationRequestId,
    );

    const formattedComment = normalizeString(trimmedComment);

    const newRating = this.ratingRepository.create({
      star,
      comment: formattedComment,
      agency: { id: agencyId },
      user: { id },
      consultationRequest: { id: consultationRequestId },
    });

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      const rating = await queryBuilder.manager
        .getRepository(Rating)
        .save(newRating);

      const notificationData: CreateNotificationRequestDto = {
        author: user,
        receiver: userAgency,
        title: ratingNotificationMessages.newRating.title,
        content: ratingNotificationMessages.newRating.content,
        status: NotificationStatusType.INFO,
        data: {
          rating: omit(rating, ['user', 'agency']),
        },
      };

      await queryBuilder.manager
        .getRepository(Notification)
        .save(notificationData);

      const system = await this.systemAdminService.getSystem();
      const { subjectMailSystem, mailContentSystem } = getSystemMail({
        system,
      });

      const subject =
        subjectMailSystem?.commentRating || subjectMail.commentRating;

      const templateContent =
        mailContentSystem?.commentRating || mailContent.commentRating;

      const ratingLink = `account/review`;
      const mailData: SendDynamicMailRequestDto = {
        to: userAgency.email,
        content: formatMailContent(templateContent, {
          fullName: user.fullName,
          comment: formattedComment,
        }),
        viewLink: ratingLink,
        subject,
      };
      await this.mailService.sendDynamicMail(mailData);
    });

    return this.ratingRepository.save(newRating);
  }

  async updateRating(
    userId: number,
    ratingId: number,
    payload: UpdateRatingRequestDto,
  ) {
    const user = await this.userService.findById(userId);
    const isAgency = user.role === UserRole.AGENCY;

    const rating = await this.ratingRepository.findOne({
      where: { id: ratingId },
      loadEagerRelations: false,
      relations: ['user', 'agency', 'agency.user'],
    });

    if (!rating) {
      throw new NotFoundException(ratingError.RATING_NOT_FOUND);
    }

    if (isAgency && rating.agency.id !== user.agency.id) {
      throw new ForbiddenException(ratingError.YOU_DO_NOT_HAVE_PERMISSION);
    }

    if (!isAgency && rating.user.id !== user.id) {
      throw new ForbiddenException(ratingError.YOU_DO_NOT_HAVE_PERMISSION);
    }

    const { reply } = rating;
    const formattedReply = normalizeString(payload.content);
    const newReply: Reply = {
      isAgency,
      content: formattedReply,
      createdAt: new Date(),
    };

    let fullName: string = '';
    let mailTo: string = '';
    let author: User;
    let receiver: User;

    if (isAgency) {
      fullName = rating.user.fullName;
      mailTo = rating.user.email;
      author = rating.agency.user;
      receiver = rating.user;
    } else {
      fullName = rating.agency.user.fullName;
      mailTo = rating.agency.user.email;
      author = rating.user;
      receiver = rating.agency.user;
    }

    if (reply) {
      rating.reply.data.push(newReply);
    } else {
      rating.reply = { data: [newReply] };
    }

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager.getRepository(Rating).save(rating);

      const notificationData: CreateNotificationRequestDto = {
        author,
        receiver,
        title: ratingNotificationMessages.replyComment.title,
        content: ratingNotificationMessages.replyComment.content,
        status: NotificationStatusType.INFO,
        data: {
          rating: omit(rating, ['user', 'agency']),
        },
      };

      await queryBuilder.manager
        .getRepository(Notification)
        .save(notificationData);

      const ratingLink = `account/review`;
      const system = await this.systemAdminService.getSystem();
      const { subjectMailSystem, mailContentSystem } = getSystemMail({
        system,
      });

      const subject = subjectMailSystem?.replyRating || subjectMail.replyRating;

      const templateContent =
        mailContentSystem?.replyRating || mailContent.replyRating;

      const mailData: SendDynamicMailRequestDto = {
        to: mailTo,
        content: formatMailContent(templateContent, {
          fullName,
          comment: formattedReply,
        }),
        viewLink: ratingLink,
        subject,
      };
      await this.mailService.sendDynamicMail(mailData);
    });

    return successMessage;
  }
}
