import { MailHistoryHelper } from './helper/mailHistory.helper';
import { ConsultationRequestHelper } from './helper/consultationRequest.helper';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Injectable,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConsultationRequest } from './entities/consultationRequest.entity';
import { DeepPartial, FindOneOptions, Repository } from 'typeorm';
import { CreateConsultationRequestDto } from './dto/CreateConsultationRequest.dto';
import { ConsultationRequestStatus } from './types/consultationRequest.type';
import { VisaTypesService } from 'src/visaTypes/visaTypes.service';
import { AgencyService } from 'src/agency/agency.service';
import { consultationRequestsErrorMessages } from './consultationRequests.error';
import {
  getSystemMail,
  notificationMessage,
  successMessage,
} from 'src/utils/common';
import { GetAllConsultationRequestDto } from './dto/getAllConsultationRequest.dto';
import { Pagination } from 'nestjs-typeorm-paginate';
import { paginateItems } from 'src/utils/paginate.util';
import { User } from 'src/users/entities/user.entity';
import { UsersService } from 'src/users/user.service';
import { UserRole } from 'src/users/types/user.type';
import { NotificationsService } from 'src/notifications/notifications.service';
import { CreateNotificationDto } from 'src/notifications/dto/CreateNotification.dto';
import { MailService } from 'src/mails/mail.service';
import { UpdateStatusConsultationRequestDto } from './dto/UpdateStatusConsultationRequest.dto';
import { TwilioService } from 'src/twilio/twilio.service';
import { instanceToPlain } from 'class-transformer';
import { omit } from 'lodash';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { NullableType } from 'src/utils/nullable.type';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import Stripe from 'stripe';
import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';
import { logger } from 'src/config/logger.config';
import {
  formatMailContent,
  formatMailStatus,
  mailContent,
  subjectMail,
} from 'src/config/mail.config';
import { MailHistoryEntry } from 'src/mails/types/mailHistory.type';
import { CreateMailRemindRequestDto } from 'src/mails/dto/CreateMailRemindRequest.dto';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';
import { UpdateConsultationRequestDto } from './dto/updateChecklistConsultationRequest.dto';

@Injectable()
export class ConsultationRequestsService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  constructor(
    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepository: Repository<ConsultationRequest>,
    @InjectRepository(PaymentService)
    private readonly paymentServiceRepo: Repository<PaymentService>,
    private readonly visaTypesService: VisaTypesService,
    private readonly agencyService: AgencyService,
    private readonly userService: UsersService,
    private readonly notificationsService: NotificationsService,

    @Inject(forwardRef(() => MailService))
    private readonly mailService: MailService,
    private readonly consultationRequestHelper: ConsultationRequestHelper,
    private readonly mailHistoryHelper: MailHistoryHelper,

    @Inject(forwardRef(() => TwilioService))
    private readonly twilioService: TwilioService,

    private readonly systemAdminService: SystemAdminService,
  ) {}

  async findOne(
    conditions: FindOneOptions,
  ): Promise<NullableType<ConsultationRequest>> {
    return this.consultationRequestRepository.findOne(conditions);
  }

  async findAll(
    id: User['id'],
    payload: GetAllConsultationRequestDto,
  ): Promise<Pagination<ConsultationRequest>> {
    const { page, limit, sortBy, sortOrder } = payload;

    const user = await this.userService.findOne({
      where: { id },
      relations: ['agency'],
    });

    const isAgency = user.role === UserRole.AGENCY;

    const qb = this.consultationRequestRepository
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
      ])
      .addSelect(
        `CASE 
        WHEN consultation.status = '${ConsultationRequestStatus.PENDING}' 
        THEN 0 ELSE 1 
      END`,
        'sort_status',
      );

    if (isAgency) {
      qb.where('consultation.agency_id = :agencyId', {
        agencyId: user.agency.id,
      });
    } else {
      qb.where('consultation.user_id = :userId', { userId: id });
    }

    if (payload?.search) {
      const search = payload.search?.trim();

      if (isAgency) {
        qb.andWhere(
          `(user.full_name ILIKE :s
        OR user.email ILIKE :s 
        OR user.phone_number ILIKE :s
        OR consultation.full_name ILIKE :s
        OR consultation.location ILIKE :s)`,
          { s: `%${search}%` },
        );
      } else {
        qb.andWhere(
          `(agency.company ILIKE :s
        OR agency.businessNumber ILIKE :s 
        OR agency.address ILIKE :s
        OR consultation.full_name ILIKE :s
        OR consultation.location ILIKE :s)`,
          { s: `%${search}%` },
        );
      }
    }

    this.consultationRequestHelper.applyConsultationSort(qb, sortBy, sortOrder);

    qb.skip((page - 1) * limit).take(limit);

    const totalItems = await qb.getCount();

    return paginateItems(qb, { limit, page }, totalItems);
  }

  async create(
    req,
    payload: CreateConsultationRequestDto,
    lang: string,
  ): Promise<{ message: string; requestId: number }> {
    const {
      agencyId,
      visaType,
      travelDate,
      fullName,
      location,
      hasPassport,
      note,
      checkList,
    } = payload;
    const userId = req.user.id;

    const [visaTypes, agency, user] = await Promise.all([
      this.visaTypesService.findById(visaType, lang),
      this.agencyService.getAgencyById(agencyId),
      this.userService.findById(userId),
    ]);

    if (!visaTypes) {
      throw new NotFoundException(
        consultationRequestsErrorMessages.VISA_TYPE_NOT_FOUND,
      );
    }

    const existingRequests = await this.consultationRequestRepository.find({
      where: {
        user: { id: userId },
        agency: { id: agencyId },
      },
    });

    const hasActiveRequest = existingRequests.some(
      (request) =>
        request.status === ConsultationRequestStatus.PENDING ||
        request.status === ConsultationRequestStatus.ACCEPTED,
    );

    if (hasActiveRequest) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.PENDING_OR_ACCEPTED_REQUEST,
      );
    }

    const newTravelDate = new Date(travelDate);
    if (newTravelDate <= new Date()) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.NOT_DATE_IN_FUTURE,
      );
    }

    const data: DeepPartial<ConsultationRequest> = {
      user: { id: userId },
      agency: { id: agencyId },
      visaType: { id: visaType },
      fullName,
      location,
      hasPassport,
      travelDate,
      note,
      status: ConsultationRequestStatus.PENDING,
      checkList: checkList || null,
    };

    const newRequest = this.consultationRequestRepository.create(data);
    await this.consultationRequestRepository.save(newRequest);

    const notiData = {
      authorId: req.user.id,
      receiverId: agency.user.id,
      title: notificationMessage.sendNewRequest.title,
      content: notificationMessage.sendNewRequest.content,
      status: NotificationStatusType.SUCCESS,
      data: {
        consultationRequest: omit(newRequest, ['user', 'agency', 'visaType']),
      },
    };

    const system = await this.systemAdminService.getSystem();
    const { subjectMailSystem, mailContentSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.newConsultation || subjectMail.newConsultation;

    const templateContent =
      mailContentSystem?.newUpdateToAgency || mailContent.newUpdateToAgency;

    const templateContentNewUpdateToUser =
      mailContentSystem?.newUpdateToUser || mailContent.newUpdateToUser;

    const linkCreate = `account/request-consultation/${newRequest.id}`;

    const agencyMailData: SendDynamicMailRequestDto = {
      to: agency.user.email,
      content: formatMailContent(templateContent, {
        fullName: user.fullName,
      }),
      viewLink: linkCreate,
      subject,
    };

    const userMailData: SendDynamicMailRequestDto = {
      to: req.user.email,
      content: templateContentNewUpdateToUser,
      viewLink: linkCreate,
      subject,
    };

    await Promise.all([
      this.notificationsService.create(notiData),
      this.mailService.sendDynamicMail(agencyMailData),
      this.mailService.sendDynamicMail(userMailData),
    ]);

    return { ...successMessage, requestId: newRequest.id };
  }

  async findById(
    req,
    id: ConsultationRequest['id'],
  ): Promise<ConsultationRequest> {
    const userId = req.user.id;

    const request = await this.consultationRequestRepository.findOne({
      where: { id },
      relations: [
        'agency',
        'agency.user',
        'user',
        'visaType',
        'visaApplication',
        'twilioRoom',
      ],
      select: {
        twilioRoom: { id: true },
      },
    });

    if (!request) {
      throw new NotFoundException(
        consultationRequestsErrorMessages.REQUEST_NOT_FOUND,
      );
    }

    const isAgency = req.user.role === UserRole.AGENCY;
    const isAdmin = req.user.role === UserRole.ADMIN;

    if (!isAdmin) {
      if (isAgency && request.agency.user.id !== userId) {
        throw new ForbiddenException(
          consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
        );
      }

      if (!isAgency && request.user.id !== userId) {
        throw new ForbiddenException(
          consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
        );
      }
    }

    return instanceToPlain(request) as ConsultationRequest;
  }

  async updateStatus(
    req,
    id: number,
    payload: UpdateStatusConsultationRequestDto,
  ): Promise<{ message: string }> {
    const { status } = payload;
    const userRole = req.user.role;

    // 1. New status must not be PENDING
    if (status === ConsultationRequestStatus.PENDING) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.REQUEST_HAS_ALREADY_BEEN_PENDING,
      );
    }

    let request = await this.findById(req, id);
    await this.consultationRequestHelper.handleCheckStatusRequest(
      req,
      request,
      status,
    );

    request = omit(request, ['twilioRoom']);

    if (
      status === ConsultationRequestStatus.FINISHED &&
      UserRole.USER === userRole
    ) {
      const services = await this.paymentServiceRepo.find({
        where: { consultationRequest: { id } },
        relations: ['consultationRequest'],
      });

      if (
        services.length > 0 &&
        services[0].status === PaymentServiceStatus.HOLD
      ) {
        const paymentIntentId = services[0]?.stripePaymentIntentId;
        try {
          await this.stripe.paymentIntents.capture(paymentIntentId);
        } catch (error) {
          logger.error(`[Stripe] - {paymentIntents} - ${error}`);
          throw new BadRequestException(
            consultationRequestsErrorMessages.CAPTURE_ERROR,
          );
        }
      }
    }

    let notificationData: CreateNotificationDto | null = null;
    let email: string | null = null;

    if (userRole === UserRole.USER) {
      ({ data: notificationData, email } =
        await this.consultationRequestHelper.handleUserUpdateStatusRequest(
          req,
          request,
          status,
        ));
    } else if (userRole === UserRole.AGENCY) {
      ({ data: notificationData, email } =
        await this.consultationRequestHelper.handleAgencyUpdateStatusRequest(
          req,
          request,
          status,
        ));
    }

    return this.handleUpdateRequest(
      notificationData,
      request,
      status,
      email,
      req,
    );
  }

  async handleUpdateRequest(
    data: CreateNotificationDto,
    request: ConsultationRequest,
    status: ConsultationRequestStatus,
    email: string,
    req,
  ): Promise<{ message: string }> {
    if (!data || !request || !status || !email) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.INVALID_VALUE,
      );
    }

    request.status = status;

    if (
      status === ConsultationRequestStatus.ACCEPTED &&
      process.env.NODE_ENV !== 'test'
    ) {
      await this.twilioService.createConversation(req, {
        userId: request.user.id,
        agencyId: request.agency.id,
        consultationId: request.id,
      });
    }

    await Promise.all([
      this.consultationRequestRepository.save(request),
      this.notificationsService.create(data),
    ]);

    const content = `Your consultation request has been ${formatMailStatus(status)}`;
    const updateLink = `account/request-consultation/${request.id}`;

    const mailData: SendDynamicMailRequestDto = {
      to: email,
      content,
      viewLink: updateLink,
      subject: subjectMail.updateConsultation,
    };
    await this.mailService.sendDynamicMail(mailData);

    return successMessage;
  }

  async handleUpdateMailHistory(
    req,
    consultationId: ConsultationRequest['id'],
  ): Promise<ConsultationRequest> {
    const consultationRequest = await this.findById(req, consultationId);
    const isAgency = req.user.role === UserRole.AGENCY;

    const mailHistory: MailHistoryEntry[] = consultationRequest.mailHistory
      ? consultationRequest.mailHistory.mailHistory
      : [];

    const mailHistoryEntry: MailHistoryEntry = {
      authorId: req.user.id,
      receiverId: isAgency
        ? consultationRequest.user.id
        : consultationRequest.agency.user.id,
      updatedAt: new Date(),
    };

    const isEntryExist = await this.mailHistoryHelper.isMailHistoryEntryExist(
      mailHistory,
      mailHistoryEntry,
    );

    if (!mailHistory.length || !isEntryExist) {
      mailHistory.push(mailHistoryEntry);
      consultationRequest.mailHistory = { mailHistory };
      await this.consultationRequestRepository.save(consultationRequest);
      return instanceToPlain(consultationRequest) as ConsultationRequest;
    }

    const lastUpdated = new Date(
      await this.mailHistoryHelper.getLastUpdatedMailHistory(
        mailHistory,
        mailHistoryEntry,
      ),
    );

    const currentDate = new Date();

    if (this.mailHistoryHelper.isSameDay(lastUpdated, currentDate)) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.ALREADY_SENT_MAIL_TODAY,
      );
    }

    await this.mailHistoryHelper.updateMailHistoryEntry(
      mailHistory,
      mailHistoryEntry,
      currentDate,
    );

    consultationRequest.mailHistory = { mailHistory };
    await this.consultationRequestRepository.save(consultationRequest);
    return instanceToPlain(consultationRequest) as ConsultationRequest;
  }

  async sendMailRemindForConsultation(
    req,
    payload: CreateMailRemindRequestDto,
  ): Promise<void> {
    const { consultationId, content } = payload;
    const isAgency = req.user.role === UserRole.AGENCY;

    const consultationRequest = await this.handleUpdateMailHistory(
      req,
      consultationId,
    );

    const receivedMail = isAgency
      ? consultationRequest.user.email
      : consultationRequest.agency.user.email;

    const remindLink = `account/request-consultation/${consultationRequest.id}`;

    const mailData: SendDynamicMailRequestDto = {
      to: receivedMail,
      content,
      viewLink: remindLink,
      subject: subjectMail.sendRemind,
    };

    return await this.mailService.sendDynamicMail(mailData);
  }

  async updateChecklist(
    id: number,
    dto: UpdateConsultationRequestDto,
    user: User,
  ) {
    const consultationRequest =
      await this.consultationRequestRepository.findOne({
        where: { id, user: { id: user.id } },
        relations: ['user', 'agency', 'agency.user'],
      });

    if (!consultationRequest) {
      throw new NotFoundException(
        consultationRequestsErrorMessages.REQUEST_NOT_FOUND,
      );
    }

    if (user.role !== UserRole.USER && user.role !== UserRole.AGENCY) {
      throw new ForbiddenException(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    }

    consultationRequest.checkList = dto.checkList;

    const newRequest =
      await this.consultationRequestRepository.save(consultationRequest);

    return { ...successMessage, requestId: newRequest.id };
  }
}
