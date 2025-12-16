import { PaymentServiceHelper } from './helper/paymentService.helper';
import { NotificationsService } from './../notifications/notifications.service';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, FindOneOptions, Not, Repository } from 'typeorm';
import { ConsultationRequestsService } from 'src/consultationRequests/consultationRequests.service';
import { VisaService } from 'src/visaServices/visaService.service';
import { InjectRepository } from '@nestjs/typeorm';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { NullableType } from 'src/utils/nullable.type';
import { PaymentService } from './entities/paymentService.entity';
import { CreatePaymentServiceRequestDto } from './dto/createPaymentServiceRequest.dto';
import { CreatePaymentServiceResponseDto } from './dto/createPaymentServiceResponse.dto';
import { paymentServicesErrorMessages } from './paymentServices.error';
import {
  PaymentServiceStatus,
  PriceBreakdown,
} from './types/paymentService.type';
import Decimal from 'decimal.js';
import { createTransaction } from 'src/utils/typeormTransaction';
import { UpdatePaymentServiceStatusDto } from './dto/updatePaymentServiceRequest.dto';
import { MailService } from 'src/mails/mail.service';
import {
  formatMailContent,
  mailContent,
  subjectMail,
} from 'src/config/mail.config';
import { UpdatePaymentServiceRequestDto } from './dto/updatePaymentService.dto';
import { isFutureDate } from 'src/utils/getDate';
import { CreateNotificationDto } from 'src/notifications/dto/CreateNotification.dto';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { paymentServiceNotificationMessages } from './types/paymentServiceNotifications';
import { omit } from 'lodash';
import { Notification } from 'src/notifications/entities/notification.entity';
import {
  COMMISSION_RATE_NAME,
  CURRENCY,
  CURRENCY_NAME,
  STRIPE_FIXED_FEE_NAME,
  STRIPE_RATE_NAME,
} from 'src/config/payment.config';
import {
  GetMailContentPaymentService,
  GetPaymentServicesDueDayResponseDto,
} from './dto/getPaymentServicesDueDayResponse.dto';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';
import { UpdatePaymentServiceStatusRequestDto } from './dto/updatePaymentServiceStatus.dto';
import { logger } from 'src/config/logger.config';
import { StripeCustomerService } from 'src/stripeCustomer/stripeCustomer.service';
import { System } from 'src/system/entities/system.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { sendInvoiceMail } from './helper/sendMailInvoice.helper';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';
import { CreateNotificationRequestDto } from 'src/notifications/dto/createNotificationRequest.dto';
import { getSystemMail } from 'src/utils/common';
import { paginateItems } from 'src/utils/paginate.util';
import { Pagination } from 'nestjs-typeorm-paginate';
import { User } from 'src/users/entities/user.entity';
import { UsersService } from 'src/users/user.service';
import { UserRole } from 'src/users/types/user.type';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';
import { GetPriceBreakdownRequestDto } from './dto/getPriceBreakdownRequest';
import { calculateFee, NUMBER_OF_DECIMAL } from 'src/utils/calculateFee';

@Injectable()
export class PaymentServices {
  constructor(
    @InjectRepository(PaymentService)
    private readonly paymentServiceRepo: Repository<PaymentService>,
    @InjectRepository(System)
    private readonly systemRepo: Repository<System>,
    @InjectRepository(VisaApplication)
    private readonly visaApplicationRepo: Repository<VisaApplication>,
    private readonly consultationRequestsService: ConsultationRequestsService,
    private readonly visaService: VisaService,
    private readonly dataSource: DataSource,
    private readonly mailService: MailService,
    private readonly notificationsService: NotificationsService,
    private readonly paymentServiceHelper: PaymentServiceHelper,
    private readonly stripeCustomerService: StripeCustomerService,
    private readonly systemAdminService: SystemAdminService,
    private readonly userService: UsersService,
  ) {}

  async findOne(
    conditions: FindOneOptions<PaymentService>,
  ): Promise<NullableType<PaymentService>> {
    return this.paymentServiceRepo.findOne(conditions);
  }

  async getListConsultationServices(
    req,
    consultationId: number,
    includeServiceIds?: number[],
  ) {
    const paymentServices = await this.paymentServiceRepo.find({
      where: { consultationRequest: { id: consultationId } },
      relations: [
        'service',
        'consultationRequest',
        'consultationRequest.agency',
      ],
    });

    const consultation = await this.consultationRequestsService.findById(
      req,
      consultationId,
    );

    const response: CreatePaymentServiceResponseDto = {
      consultationId,
      visaApplicationId: consultation.visaApplication?.id,
      agencyId: consultation.agency.id,
      services: [],
      totalAmount: 0,
      status: paymentServices[0]?.status,
    };

    if (paymentServices.length === 0) {
      return response;
    }

    for (const paymentService of paymentServices) {
      if (
        includeServiceIds &&
        !includeServiceIds.includes(paymentService.service.id)
      ) {
        continue;
      }

      response.services.push({
        id: paymentService.service.id,
        paymentServiceId: paymentService.id,
        name: paymentService.service.name,
        price: paymentService.service.price,
        fixedPrice: paymentService.price,
        dueDate: paymentService.dueDate,
        note: paymentService.note || '',
        priceBreakdown: paymentService.priceBreakdown,
      });

      response.totalAmount = Number(
        new Decimal(response.totalAmount).plus(paymentService.price),
      );
    }

    return response;
  }

  async create(
    req,
    payload: CreatePaymentServiceRequestDto,
  ): Promise<CreatePaymentServiceResponseDto> {
    const { consultationId, serviceId, note, fixedPrice, dueDate } = payload;
    const userId = req.user.id;

    if (!isFutureDate(dueDate)) {
      throw new BadRequestException(
        paymentServicesErrorMessages.DATE_NOT_IN_FUTURE,
      );
    }

    const [consultationRequest, service] = await Promise.all([
      this.consultationRequestsService.findById(req, consultationId),
      this.visaService.findById(req, serviceId),
    ]);

    if (userId !== consultationRequest.agency.user.id) {
      throw new ForbiddenException(
        paymentServicesErrorMessages.AGENCY_NOT_AUTHORIZED,
      );
    }

    if (userId !== service.agency.user.id) {
      throw new ForbiddenException(
        paymentServicesErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    }

    if (consultationRequest.status !== ConsultationRequestStatus.ACCEPTED) {
      throw new BadRequestException(
        paymentServicesErrorMessages.REQUEST_NOT_ACCEPTED,
      );
    }

    if (!consultationRequest.visaApplication) {
      throw new BadRequestException(
        paymentServicesErrorMessages.VISA_APPLICATION_HAS_NOT_BEEN_CREATED,
      );
    }

    const existConsultationService = await this.paymentServiceRepo.findOne({
      where: {
        consultationRequest: { id: consultationId },
        service: { id: serviceId },
        status: Not(PaymentServiceStatus.REJECTED),
      },
    });

    if (existConsultationService) {
      throw new ConflictException(
        paymentServicesErrorMessages.CONSULTATION_SERVICE_ALREADY_EXISTED,
      );
    }

    const system = await this.systemAdminService.getSystem();
    const systemCurrency = system.find((s) => s.key === CURRENCY_NAME);

    const priceBreakdown = await this.getPriceBreakdown({
      price: fixedPrice || service.price,
    });

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      const consultationService = queryBuilder.manager
        .getRepository(PaymentService)
        .create({
          consultationRequest,
          service,
          note,
          price: fixedPrice || service.price,
          dueDate: dueDate,
          priceBreakdown,
        });

      await queryBuilder.manager
        .getRepository(PaymentService)
        .save(consultationService);

      const notificationData: CreateNotificationRequestDto = {
        author: consultationRequest.agency.user,
        receiver: consultationRequest.user,
        title: paymentServiceNotificationMessages.newPaymentService.title,
        content: paymentServiceNotificationMessages.newPaymentService.content,
        status: NotificationStatusType.SUCCESS,
        data: {
          visaApplication: omit(consultationRequest.visaApplication, ['user']),
        },
      };

      await queryBuilder.manager
        .getRepository(Notification)
        .save(notificationData);
    });

    await sendInvoiceMail({
      user: consultationRequest.user,
      agency: consultationRequest.agency,
      service,
      fixedPrice,
      stripeCustomerService: this.stripeCustomerService,
      systemRepo: this.systemRepo,
      mailService: this.mailService,
      currency: systemCurrency?.value,
    });

    const paymentLink = `account/visa-application-submitted/${consultationRequest.visaApplication.id}/payment`;

    const { subjectMailSystem, mailContentSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.createPaymentService ||
      subjectMail.createPaymentService;

    const templateContent =
      mailContentSystem?.createPaymentService ||
      mailContent.createPaymentService;

    const mailData: SendDynamicMailRequestDto = {
      to: consultationRequest.user.email,
      content: formatMailContent(templateContent, {
        fullName: consultationRequest.agency.user.fullName,
        serviceName: service.name,
        price: fixedPrice ? fixedPrice.toString() : service.price.toString(),
        currency: systemCurrency?.value || CURRENCY,
        dueDate: new Date(dueDate).toDateString(),
      }),
      viewLink: paymentLink,
      subject,
    };

    await this.mailService.sendDynamicMail(mailData);

    const listConsultationServices = await this.getListConsultationServices(
      req,
      consultationId,
    );

    return listConsultationServices;
  }

  async removePaymentService(
    req,
    id: PaymentService['id'],
  ): Promise<CreatePaymentServiceResponseDto> {
    const paymentService = await this.findById(id);

    if (paymentService.status !== PaymentServiceStatus.PENDING) {
      throw new BadRequestException(
        paymentServicesErrorMessages.FAILED_TO_REMOVE_PAYMENT_SERVICE,
      );
    }

    const agencyId = paymentService.service.agency?.user.id;

    if (agencyId !== req.user.id) {
      throw new ForbiddenException(
        paymentServicesErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    }

    await this.paymentServiceRepo.delete({ id });

    const response = await this.getListConsultationServices(
      req,
      paymentService.consultationRequest.id,
    );

    return response;
  }

  async findById(id: PaymentService['id']): Promise<PaymentService> {
    const paymentService = await this.paymentServiceRepo.findOne({
      where: { id },
      relations: [
        'consultationRequest',
        'consultationRequest.user',
        'consultationRequest.visaApplication',
        'service',
        'service.agency',
        'service.agency.user',
      ],
    });

    if (!paymentService) {
      throw new NotFoundException(
        paymentServicesErrorMessages.PAYMENT_SERVICE_NOT_FOUND,
      );
    }

    return paymentService;
  }

  async updatePaymentServiceStatusFromStripe(
    id: PaymentService['id'],
    payload: UpdatePaymentServiceStatusDto,
  ): Promise<void> {
    const paymentService = await this.findById(id);

    await this.paymentServiceRepo.update(id, payload);

    if (paymentService.status !== payload.status) {
      const visaApplicationId =
        paymentService.consultationRequest.visaApplication.id;

      const paymentLink = `account/visa-application-submitted/${visaApplicationId}/payment`;

      const system = await this.systemAdminService.getSystem();
      const { subjectMailSystem, mailContentSystem } = getSystemMail({
        system,
      });

      const subject =
        subjectMailSystem?.newVisaApplication || subjectMail.newVisaApplication;

      const templateContent =
        mailContentSystem?.paymentServiceStatus ||
        mailContent.paymentServiceStatus;

      const mailData: SendDynamicMailRequestDto = {
        to: paymentService.service.agency.user.email,
        content: formatMailContent(templateContent, {
          fullName: paymentService.consultationRequest.user.fullName,
          serviceName: paymentService.service.name,
          status: paymentService.status,
        }),
        viewLink: paymentLink,
        subject,
      };

      await this.mailService.sendDynamicMail(mailData);
    }

    return;
  }

  async update(
    req,
    id: PaymentService['id'],
    payload: UpdatePaymentServiceRequestDto,
  ): Promise<CreatePaymentServiceResponseDto> {
    const userId = req.user.id;
    const { serviceId, note, fixedPrice, dueDate } = payload;

    const paymentService = await this.findById(id);

    if (
      paymentService.status !== PaymentServiceStatus.PENDING &&
      paymentService.status !== PaymentServiceStatus.REJECTED
    ) {
      throw new BadRequestException(
        paymentServicesErrorMessages.USER_HAS_MADE_PAYMENT,
      );
    }

    let currentService = paymentService.service;

    if (serviceId) {
      currentService = await this.visaService.findById(req, serviceId);
    }

    if (userId !== currentService.agency.user.id) {
      throw new ForbiddenException(
        paymentServicesErrorMessages.AGENCY_NOT_AUTHORIZED,
      );
    }

    if (dueDate && !isFutureDate(dueDate)) {
      throw new BadRequestException(
        paymentServicesErrorMessages.DATE_NOT_IN_FUTURE,
      );
    }

    const isDuplicatePaymentService = await this.paymentServiceRepo.findOne({
      where: {
        consultationRequest: { id: paymentService.consultationRequest.id },
        service: { id: currentService.id },
        id: Not(id),
      },
    });

    if (isDuplicatePaymentService) {
      throw new ConflictException(
        paymentServicesErrorMessages.CONSULTATION_SERVICE_ALREADY_EXISTED,
      );
    }

    const system = await this.systemAdminService.getSystem();

    let priceBreakdown: PriceBreakdown = paymentService.priceBreakdown;

    if (fixedPrice) {
      priceBreakdown = await this.getPriceBreakdown({
        price: fixedPrice,
      });
    }

    const updatePaymentService: Partial<PaymentService> = {
      service: currentService,
      note,
      price: fixedPrice || currentService.price,
      dueDate: dueDate ?? paymentService.dueDate,
      status: PaymentServiceStatus.PENDING,
      priceBreakdown,
    };

    const notificationData: CreateNotificationDto = {
      authorId: currentService.agency.user.id,
      receiverId: paymentService.consultationRequest.user.id,
      title: paymentServiceNotificationMessages.updatePaymentService.title,
      content: paymentServiceNotificationMessages.updatePaymentService.content,
      status: NotificationStatusType.SUCCESS,
      data: {
        visaApplication: omit(
          paymentService.consultationRequest.visaApplication,
          ['user'],
        ),
      },
    };

    await Promise.all([
      this.paymentServiceRepo.update({ id }, updatePaymentService),
      this.notificationsService.create(notificationData),
    ]);

    const visaApplicationId =
      paymentService.consultationRequest.visaApplication.id;
    const paymentLink = `account/visa-application-submitted/${visaApplicationId}/payment`;

    const systemCurrency = system.find((s) => s.key === CURRENCY_NAME);

    const { subjectMailSystem, mailContentSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.updatePaymentService ||
      subjectMail.updatePaymentService;

    const templateContent =
      mailContentSystem?.updatePaymentService ||
      mailContent.updatePaymentService;

    const mailData: SendDynamicMailRequestDto = {
      to: paymentService.consultationRequest.user.email,
      content: formatMailContent(templateContent, {
        fullName: currentService.agency.user.fullName,
        serviceName: currentService.name,
        price: fixedPrice
          ? fixedPrice.toString()
          : currentService.price.toString(),
        currency: systemCurrency?.value || CURRENCY,
        dueDate: new Date(dueDate).toDateString(),
      }),
      viewLink: paymentLink,
      subject,
    };

    await this.mailService.sendDynamicMail(mailData);

    await sendInvoiceMail({
      user: paymentService.consultationRequest.user,
      agency: paymentService.service.agency,
      service: currentService,
      fixedPrice,
      stripeCustomerService: this.stripeCustomerService,
      systemRepo: this.systemRepo,
      mailService: this.mailService,
      currency: systemCurrency?.value,
    });

    const listConsultationServices = await this.getListConsultationServices(
      req,
      paymentService.consultationRequest.id,
    );

    return listConsultationServices;
  }

  async updateStatus(
    req,
    id: PaymentService['id'],
    payload: UpdatePaymentServiceStatusRequestDto,
  ): Promise<void> {
    if (payload.status !== PaymentServiceStatus.REJECTED) {
      throw new BadRequestException(
        paymentServicesErrorMessages.INVALID_STATUS,
      );
    }

    const paymentService = await this.findById(id);

    if (paymentService.status !== PaymentServiceStatus.PENDING) {
      throw new BadRequestException(
        paymentServicesErrorMessages.USER_HAS_MADE_PAYMENT,
      );
    }

    if (paymentService.consultationRequest.user.id !== req.user.id) {
      throw new ForbiddenException(
        paymentServicesErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    }

    const visaApplication = await this.visaApplicationRepo.findOne({
      where: {
        consultationRequest: { id: paymentService.consultationRequest.id },
      },
    });

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager
        .getRepository(PaymentService)
        .update({ id }, payload);

      const notificationData: CreateNotificationRequestDto = {
        author: paymentService.service.agency.user,
        receiver: paymentService.consultationRequest.user,
        title: paymentServiceNotificationMessages.rejectPaymentService.title,
        content:
          paymentServiceNotificationMessages.rejectPaymentService.content,
        status: NotificationStatusType.WARNING,
        data: {
          consultationRequest: omit(paymentService.consultationRequest, [
            'user',
            'agency',
            'visaType',
          ]),
        },
      };

      await queryBuilder.manager
        .getRepository(Notification)
        .save(notificationData);
    });

    const paymentLink = `account/visa-application-submitted/${visaApplication.id}/payment`;

    const system = await this.systemAdminService.getSystem();
    const { subjectMailSystem, mailContentSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.updatePaymentService ||
      subjectMail.updatePaymentService;

    const templateContent =
      mailContentSystem?.paymentServiceRejected ||
      mailContent.paymentServiceRejected;

    const mailData: SendDynamicMailRequestDto = {
      to: paymentService.service.agency.user.email,
      content: formatMailContent(templateContent, {
        fullName: paymentService.consultationRequest.user.fullName,
        serviceName: paymentService.service.name,
        rejectReason: payload.rejectReason,
      }),
      viewLink: paymentLink,
      subject,
    };

    await this.mailService.sendDynamicMail(mailData);
  }

  async findAll(): Promise<PaymentService[]> {
    return this.paymentServiceRepo.find({
      relations: ['service', 'consultationRequest.visaApplication'],
    });
  }

  async getListPaymentDueDate(): Promise<
    GetPaymentServicesDueDayResponseDto[]
  > {
    const listPaymentService = await this.findAll();

    if (!listPaymentService.length) {
      logger.info('[REMIND_PAYMENT] No payment service found');

      return;
    }

    const system = await this.systemAdminService.getSystem();
    const { mailContentSystem } = getSystemMail({
      system,
    });

    const mailContentList: GetMailContentPaymentService = {
      oneDayLeft:
        mailContentSystem?.remindPaymentServiceOneDayLeft ||
        mailContent.remindPaymentServiceOneDayLeft,
      today:
        mailContentSystem?.remindPaymentServiceToday ||
        mailContent.remindPaymentServiceToday,
      expired:
        mailContentSystem?.remindPaymentServiceExpired ||
        mailContent.remindPaymentServiceExpired,
    };

    return listPaymentService
      .filter((paymentService) => {
        return (
          this.paymentServiceHelper.shouldCheckDueDate(paymentService.status) &&
          this.paymentServiceHelper.isRemindDay(paymentService.dueDate)
        );
      })
      .map((paymentService) => {
        return {
          id: paymentService.id,
          email: paymentService.consultationRequest.user.email,
          content: this.paymentServiceHelper.getMailContentPaymentService(
            paymentService.dueDate,
            paymentService.service.name,
            mailContentList,
          ),
          visaApplicationId:
            paymentService.consultationRequest.visaApplication.id,
        };
      });
  }

  async sendMailRemindPaymentService(): Promise<
    GetPaymentServicesDueDayResponseDto[]
  > {
    const listRemindPaymentServices = await this.getListPaymentDueDate();

    if (!listRemindPaymentServices?.length) {
      logger.info('[REMIND_PAYMENT] No payment service due date found');

      return;
    }

    const system = await this.systemAdminService.getSystem();
    const { subjectMailSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.remindPaymentService ||
      subjectMail.remindPaymentService;

    await this.paymentServiceHelper.sendMailInBatches(
      listRemindPaymentServices,
      async (remindService) => {
        const mailData: SendDynamicMailRequestDto = {
          to: remindService.email,
          content: remindService.content,
          viewLink: `account/visa-application-submitted/${remindService.visaApplicationId}/payment`,
          subject,
        };

        await this.mailService.sendDynamicMail(mailData);
      },
    );

    return listRemindPaymentServices;
  }

  async getListPaymentServices(
    id: User['id'],
    payload: PaginateRequestDto,
  ): Promise<Pagination<PaymentService>> {
    const { page, limit } = payload;

    const user = await this.userService.findOne({
      where: { id },
      relations: ['agency'],
    });

    const isAgency = user.role === UserRole.AGENCY;

    const queryBuilder = this.paymentServiceRepo
      .createQueryBuilder('paymentService')
      .leftJoin('paymentService.consultationRequest', 'consultation')
      .leftJoin('consultation.visaApplication', 'visaApplication')
      .leftJoin('paymentService.service', 'service')
      .leftJoin('consultation.user', 'user')
      .leftJoin('consultation.agency', 'agency')
      .addSelect([
        'paymentService.note',
        'paymentService.stripe_payment_intent_id',
        'paymentService.status',
        'paymentService.paid_at',
        'paymentService.price',
        'paymentService.due_date',
        'paymentService.reject_reason',
        'paymentService.price_breakdown',
        'paymentService.created_at',
        'paymentService.updated_at',
      ])
      .addSelect(['consultation.id', 'consultation.status'])
      .addSelect(['service.id', 'service.price'])
      .addSelect(['user.id'])
      .addSelect(['agency.id'])
      .addSelect(['visaApplication.id'])
      .orderBy('paymentService.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (isAgency) {
      queryBuilder.where('consultation.agency_id = :agencyId', {
        agencyId: user.agency.id,
      });
    } else {
      queryBuilder.where('consultation.user_id = :userId', {
        userId: id,
      });
    }

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async getPriceBreakdown(
    payload: GetPriceBreakdownRequestDto,
  ): Promise<PriceBreakdown> {
    const { price } = payload;

    const system = await this.systemAdminService.getSystem();

    const systemFeeRate = Number(
      system?.find((s) => s.key === COMMISSION_RATE_NAME)?.value || 0,
    );

    const stripeFeeRate = Number(
      system?.find((s) => s.key === STRIPE_RATE_NAME)?.value || 0,
    );

    const stripeFixedFee = Number(
      system?.find((s) => s.key === STRIPE_FIXED_FEE_NAME)?.value || 0,
    );

    const systemFee = calculateFee(price, systemFeeRate);
    const stripeFee = calculateFee(price, stripeFeeRate);

    const agencyRevenue = new Decimal(price)
      .minus(systemFee)
      .minus(stripeFee)
      .minus(stripeFixedFee)
      .toDecimalPlaces(NUMBER_OF_DECIMAL)
      .toNumber();

    const userCharge = new Decimal(price)
      .toDecimalPlaces(NUMBER_OF_DECIMAL)
      .toNumber();

    return {
      systemFeeRate,
      systemFee,
      stripeFee,
      stripeFeeRate,
      stripeFixedFee,
      agencyRevenue,
      userCharge,
    };
  }
}
