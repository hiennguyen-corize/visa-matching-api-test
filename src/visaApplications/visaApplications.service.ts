import { VisaAttachmentFileService } from 'src/visaAttachmentFile/visaAttachmentFile.service';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOneOptions, Repository } from 'typeorm';
import { VisaApplication } from './entities/visaApplication.entity';
import { CreateVisaApplicationRequestDto } from './dto/createVisaApplicationRequest.dto';
import { NOTE_NOTE, VisaApplicationStatus } from './types/visaApplication.type';
import { User } from 'src/users/entities/user.entity';
import { VisaService } from 'src/visaServices/visaService.service';
import { visaApplicationError } from './visaApplication.error';
import { ConsultationRequestsService } from 'src/consultationRequests/consultationRequests.service';
import { GetAllVisaApplicationRequest } from './dto/getAllVisaApplicationRequest.dto';
import { paginateItems } from 'src/utils/paginate.util';
import { Pagination } from 'nestjs-typeorm-paginate';
import { StorageService } from 'src/storages/storage.service';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { createTransaction } from 'src/utils/typeormTransaction';
import { getSystemMail, successMessage } from 'src/utils/common';
import { UpdateStatusVisaApplicationRequestDto } from './dto/updateStatusVisaApplicationRequest.dto';
import { VisaApplicationProgress } from 'src/visaApplicationProgress/entities/visaApplicationProgress.entity';
import { Notification } from 'src/notifications/entities/notification.entity';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { NotificationType } from 'src/notifications/types/notificationType.type';
import { omit } from 'lodash';
import { MailService } from 'src/mails/mail.service';
import { CreateProgressRequestDto } from 'src/visaApplicationProgress/dto/createProgressRequest.dto';
import { CreateNotificationVisaApplicationRequestDto } from './dto/CreateNotificationVisaApplicationRequest.dto';
import { VisaApplicationHelper } from './helper/visaApplication.helper';
import { UserRole } from 'src/users/types/user.type';
import { UsersService } from 'src/users/user.service';
import { NullableType } from 'src/utils/nullable.type';
import { VisaAttachmentFile } from 'src/visaAttachmentFile/entities/visaAttachmentFile.entity';
import { AgencyService } from 'src/agency/agency.service';
import {
  GetVisaApplicationByIdResponseDto,
  ServiceDto,
} from './dto/getVisaApplicationByIdResponse.dto';
import { VisaFileType } from 'src/visaAttachmentFile/types/visaFileType.type';
import { CreateVisaAttachmentFileRequestDto } from 'src/visaAttachmentFile/dto/CreateVisaAttachmentFileRequest.dto';
import {
  formatMailContent,
  formatMailStatus,
  mailContent,
  subjectMail,
} from 'src/config/mail.config';
import { UpdateVisaApplicationDto } from './dto/updateVisaApplicationRequest.dto';
import { PaymentServices } from 'src/paymentServices/paymentServices.service';
import { CreatePaymentServiceResponseDto } from 'src/paymentServices/dto/createPaymentServiceResponse.dto';
import { InfoApplicationCommentDto } from './dto/infoApplicationComment.dto';
import { InfoApplicationCommentRequestDto } from './dto/infoApplicationCommentRequest.dto';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';
import { PaymentsService } from 'src/payments/payments.service';
import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';

@Injectable()
export class VisaApplicationsService {
  constructor(
    @InjectRepository(VisaApplication)
    private readonly visaApplicationRepo: Repository<VisaApplication>,
    @InjectRepository(VisaApplicationProgress)
    private readonly visaApplicationProgressRepo: Repository<VisaApplicationProgress>,
    @InjectRepository(VisaAttachmentFile)
    private readonly visaAttachmentFileRepo: Repository<VisaAttachmentFile>,
    private readonly visaService: VisaService,
    private readonly consultationRequestService: ConsultationRequestsService,
    private readonly storageService: StorageService,
    private readonly visaAttachmentFileService: VisaAttachmentFileService,
    private readonly dataSource: DataSource,
    private readonly mailService: MailService,
    private readonly usersService: UsersService,
    private readonly visaApplicationHelper: VisaApplicationHelper,
    private readonly agencyService: AgencyService,
    private readonly paymentServices: PaymentServices,
    private readonly stripePayments: PaymentsService,
    private readonly systemAdminService: SystemAdminService,
  ) {}

  async findOne(
    options: FindOneOptions<VisaApplication>,
  ): Promise<NullableType<VisaApplication>> {
    return this.visaApplicationRepo.findOne(options);
  }

  async create(
    id: User['id'],
    payload: CreateVisaApplicationRequestDto,
  ): Promise<VisaApplication> {
    const { serviceIds, infoApplication, consultationRequestId } = payload;
    const { passportScanId, photoId } = infoApplication;

    const fileIds: number[] = [...infoApplication.supportingDocIds];
    if (passportScanId) {
      fileIds.push(passportScanId);
    }

    if (photoId) {
      fileIds.push(photoId);
    }

    const user = await this.usersService.findOne({ where: { id } });
    const isAgency = user.role === UserRole.AGENCY;

    if (serviceIds) {
      for (const serviceId of serviceIds) {
        const service = await this.visaService.findOne({
          where: { id: serviceId },
          relations: { agency: true },
        });

        if (!service) {
          throw new NotFoundException(visaApplicationError.SERVICE_NOT_FOUND);
        }
      }
    }

    const [existedVisaApplication, consultationRequest] = await Promise.all([
      this.visaApplicationRepo.findOne({
        where: {
          user: { id },
          consultationRequest: { id: consultationRequestId },
        },
      }),
      this.consultationRequestService.findOne({
        where: [
          {
            id: consultationRequestId,
            status: ConsultationRequestStatus.ACCEPTED,
            user: { id },
          },
          {
            id: consultationRequestId,
            status: ConsultationRequestStatus.PROCESSING,
            user: { id },
          },
        ],
        relations: { agency: { services: true } },
      }),
    ]);

    const agencyServiceIds = consultationRequest?.agency?.services.map(
      (service) => service.id,
    );

    if (
      serviceIds &&
      !serviceIds.every((id) => agencyServiceIds.includes(id))
    ) {
      throw new BadRequestException(
        visaApplicationError.SOME_SERVICE_IDS_ARE_INVALID_OR_DO_NOT_BELONG_TO_THE_AGENCY,
      );
    }

    if (existedVisaApplication) {
      throw new ConflictException(
        visaApplicationError.VISA_APPLICATION_ALREADY_EXIST,
      );
    }

    if (!consultationRequest) {
      throw new NotFoundException(
        visaApplicationError.CONSULTATION_REQUEST_NOT_FOUND,
      );
    }

    let files = null;

    if (fileIds) {
      const listFiles = fileIds.map((fileId) =>
        this.storageService.findOne({ where: { id: fileId } }).then((file) => {
          if (!file) {
            throw new BadRequestException(visaApplicationError.FILE_NOT_FOUND);
          }
          return file;
        }),
      );

      files = await Promise.all(listFiles);
    }

    // TODO: Check if supportingDocIds exist

    const runQuery = createTransaction(this.dataSource);
    let visaApplication: VisaApplication = null;

    const agencyId = consultationRequest.agency.id;

    const agency = await this.agencyService.getAgencyById(agencyId);

    await runQuery(async (queryBuilder) => {
      const visaApplicationRepo =
        queryBuilder.manager.getRepository(VisaApplication);

      const visaAttachmentRepo =
        queryBuilder.manager.getRepository(VisaAttachmentFile);

      const visa = visaApplicationRepo.create({
        user: { id },
        serviceIds,
        infoApplication: infoApplication,
        consultationRequest: {
          id: consultationRequestId,
        },
        status: VisaApplicationStatus.READY,
      });

      visaApplication = await visaApplicationRepo.save(visa);

      const progressRequest: CreateProgressRequestDto = {
        visaApplication,
        progress: {
          status: VisaApplicationStatus.READY,
          note: NOTE_NOTE,
          timestamp: new Date(),
        },
      };

      await queryBuilder.manager
        .getRepository(VisaApplicationProgress)
        .save(progressRequest);

      if (files) {
        const visaAttachmentFile = files.map(async (file) => {
          const newAttachmentFile = await visaAttachmentRepo.create({
            file: { id: file.id },
            visaApplication: { id: visaApplication.id },
            type: isAgency ? VisaFileType.AGENCY : VisaFileType.USER,
          });

          return visaAttachmentRepo.save(newAttachmentFile);
        });

        await Promise.all(visaAttachmentFile);
      }

      const notificationNote =
        await this.visaApplicationHelper.handleCheckVisaApplicationStatus(
          visaApplication,
          VisaApplicationStatus.READY,
        );

      const notiRequest: CreateNotificationVisaApplicationRequestDto = {
        author: user,
        receiver: agency.user,
        title: notificationNote.title,
        content: notificationNote.content,
        status: NotificationStatusType.SUCCESS,
        type: NotificationType.CONSULTATION,
        data: {
          visaApplication: omit(visaApplication, ['user']),
        },
      };

      await queryBuilder.manager.getRepository(Notification).save(notiRequest);
    });

    const system = await this.systemAdminService.getSystem();
    const { subjectMailSystem, mailContentSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.newVisaApplication || subjectMail.newVisaApplication;

    const templateContent =
      mailContentSystem?.newVisaApplication || mailContent.newVisaApplication;
    const visaLink = `account/visa-application-submitted/${visaApplication.id}/overview`;

    const mailData: SendDynamicMailRequestDto = {
      to: agency.user.email,
      content: formatMailContent(templateContent, {
        fullName: user.fullName,
      }),
      viewLink: visaLink,
      subject,
    };
    await this.mailService.sendDynamicMail(mailData);

    return visaApplication;
  }

  async update(
    user: Pick<User, 'id' | 'role'>,
    id: number,
    payload: UpdateVisaApplicationDto,
  ): Promise<void> {
    const visaApplication = await this.visaApplicationRepo.findOne({
      where: { id, user: { id: user.id } },
      relations: {
        visaAttachmentFiles: { file: true },
        progresses: true,
      },
    });

    if (!visaApplication) {
      throw new NotFoundException(
        visaApplicationError.VISA_APPLICATION_NOT_FOUND,
      );
    }

    if (
      visaApplication.status !==
        VisaApplicationStatus.ADDITIONAL_DOCUMENTS_REQUIRED &&
      visaApplication.status !== VisaApplicationStatus.UPDATED
    ) {
      throw new BadRequestException(
        visaApplicationError.VISA_APPLICATION_CANNOT_BE_UPDATED,
      );
    }

    const currentFileIds = visaApplication.visaAttachmentFiles.map(
      (f) => f.file.id,
    );

    const newFileIds: number[] = [];
    if (payload.infoApplication) {
      const { photoId, passportScanId, supportingDocIds } =
        payload.infoApplication;
      if (photoId) {
        newFileIds.push(photoId);
      }
      if (passportScanId) {
        newFileIds.push(passportScanId);
      }
      if (Array.isArray(supportingDocIds)) {
        newFileIds.push(...supportingDocIds);
      }
    }

    const updates: { oldId: number; newId: number }[] = [];
    const maxLength = Math.max(currentFileIds.length, newFileIds.length);

    for (let i = 0; i < maxLength; i++) {
      const oldId = currentFileIds[i];
      const newId = newFileIds[i];
      if (oldId !== newId && newId != null) {
        updates.push({ oldId, newId });
      }
    }

    const filteredUpdates = updates.filter(
      ({ oldId, newId }) =>
        newId != null && oldId !== newId && !currentFileIds.includes(newId),
    );

    for (const { oldId, newId } of filteredUpdates) {
      const attachment = visaApplication.visaAttachmentFiles.find(
        (f) => f.file.id === oldId,
      );

      if (attachment) {
        await this.visaAttachmentFileRepo.update(attachment.id, {
          file: { id: newId },
        });
      }
    }

    await this.visaApplicationRepo.update(id, payload);
  }

  async updateStatus(
    user: Pick<User, 'id' | 'role'>,
    id: VisaApplication['id'],
    payload: UpdateStatusVisaApplicationRequestDto,
  ): Promise<{ message: string }> {
    let comments = '';
    const { newStatus, note, infoApplicationComment } = payload;

    const isAgency = user.role === UserRole.AGENCY;

    if (isAgency && newStatus === VisaApplicationStatus.READY) {
      throw new BadRequestException(
        visaApplicationError.INVALID_VISA_APPLICATION_STATUS,
      );
    }

    if (
      !isAgency &&
      newStatus !== VisaApplicationStatus.READY &&
      newStatus !== VisaApplicationStatus.UPDATED
    ) {
      throw new BadRequestException(
        visaApplicationError.INVALID_VISA_APPLICATION_STATUS,
      );
    }

    const visaApplication = await this.findOne({
      where: { id },
      relations: {
        user: true,
        consultationRequest: {
          agency: { user: true },
        },
      },
    });

    const [agency, existingUser] = await Promise.all([
      this.usersService.findById(user.id),
      this.usersService.findById(visaApplication.user.id),
    ]);

    if (
      visaApplication.status === VisaApplicationStatus.ISSUED ||
      visaApplication.status === VisaApplicationStatus.REFUSED
    ) {
      throw new BadRequestException(
        visaApplicationError.VISA_APPLICATION_RESOLVED,
      );
    }

    if (newStatus === visaApplication.status) {
      throw new BadRequestException(
        visaApplicationError.INVALID_VISA_APPLICATION,
      );
    }

    if (newStatus === VisaApplicationStatus.ADMINISTRATIVE_PROCESSING) {
      const paymentService =
        await this.paymentServices.getListConsultationServices(
          { user: existingUser },
          visaApplication.consultationRequest.id,
        );

      if (!paymentService.totalAmount) {
        throw new BadRequestException(
          visaApplicationError.AGENCY_MUST_ADD_AT_LEAST_ONE_SERVICE,
        );
      }
    }

    if (newStatus === VisaApplicationStatus.REFUSED) {
      const paymentService = await this.paymentServices.findOne({
        where: {
          consultationRequest: { id: visaApplication.consultationRequest.id },
        },
      });
      if (
        paymentService &&
        paymentService.status === PaymentServiceStatus.HOLD
      ) {
        await this.stripePayments.createRefunds({
          paymentServiceId: paymentService.id,
        });
      }
    }

    const notificationNote =
      await this.visaApplicationHelper.handleCheckVisaApplicationStatus(
        visaApplication,
        newStatus,
      );

    const progressRequest: CreateProgressRequestDto = {
      visaApplication,
      progress: {
        status: newStatus,
        note,
        timestamp: new Date(),
      },
    };

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager
        .getRepository(VisaApplication)
        .update(id, { status: newStatus });

      await queryBuilder.manager
        .getRepository(VisaApplicationProgress)
        .save(progressRequest);

      const newVisaApplication = await this.findById(id, user.id);

      comments = this.visaApplicationHelper.handleGetListCommentVisaApplication(
        newVisaApplication.infoApplication,
        infoApplicationComment,
      );

      const notiRequest: CreateNotificationVisaApplicationRequestDto = {
        author: isAgency ? agency : existingUser,
        receiver: isAgency
          ? existingUser
          : visaApplication.consultationRequest.agency.user,
        title: notificationNote.title,
        content: notificationNote.content,
        status: NotificationStatusType.SUCCESS,
        type: NotificationType.VISA_DOCUMENT,
        data: {
          visaApplication: omit(newVisaApplication, ['user']),
        },
      };

      await queryBuilder.manager.getRepository(Notification).save(notiRequest);
    });

    const visaUpdateLink = `account/visa-application-review/${id}`;
    const system = await this.systemAdminService.getSystem();
    const { subjectMailSystem, mailContentSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.updateVisaApplication ||
      subjectMail.updateVisaApplication;

    const templateContent =
      mailContentSystem?.newUpdateStatus || mailContent.newUpdateStatus;

    const mailData: SendDynamicMailRequestDto = {
      to: isAgency
        ? existingUser.email
        : visaApplication.consultationRequest.agency.user.email,
      content: formatMailContent(templateContent, {
        fullName: isAgency
          ? existingUser.fullName
          : visaApplication.consultationRequest.agency.user.fullName,
        status: formatMailStatus(newStatus),
        comments,
      }),
      viewLink: visaUpdateLink,
      subject,
    };

    await this.mailService.sendDynamicMail(mailData);

    return successMessage;
  }

  async findById(
    id: VisaApplication['id'],
    userId: User['id'],
  ): Promise<GetVisaApplicationByIdResponseDto> {
    const user = await this.usersService.findOne({
      where: { id: userId },
      relations: ['agency'],
    });

    const isAgency = user.role === UserRole.AGENCY;
    const isAdmin = user.role === UserRole.ADMIN;

    const queryBuilder = this.visaApplicationRepo
      .createQueryBuilder('visaApplication')
      .leftJoin('visaApplication.user', 'user')
      .leftJoin('visaApplication.consultationRequest', 'consultationRequest')
      .leftJoin('consultationRequest.rating', 'rating')
      .leftJoin('consultationRequest.agency', 'agency')
      .leftJoin('agency.user', 'agencyUser')
      .leftJoin(
        'visaApplication.progresses',
        'progress',
        `
    progress.id = (
      SELECT p2.id
      FROM visa_application_progress p2
      WHERE p2.visa_application_id = "visaApplication"."id"
      ORDER BY p2.created_at DESC
      LIMIT 1
    )
    `,
      )
      .select([
        'visaApplication.id',
        'visaApplication.createdAt',
        'visaApplication.status',
        'visaApplication.infoApplication',
        'visaApplication.infoApplicationComment',
        'visaApplication.serviceIds',
      ])
      .addSelect([
        'visaApplication.id',
        'visaApplication.status',
        'progress.id',
        'progress.progress',
        'progress.createdAt',
      ])
      .addSelect(['user.id', 'user.email', 'user.userName'])
      .addSelect([
        'consultationRequest.id',
        'consultationRequest.fullName',
        'consultationRequest.status',
      ])
      .addSelect([
        'agency.id',
        'agency.company',
        'agency.businessNumber',
        'agency.address',
        'agency.language',
      ])
      .addSelect([
        'agencyUser.id',
        'agencyUser.fullName',
        'agencyUser.email',
        'agencyUser.phoneNumber',
        'agencyUser.avatar',
      ])
      .addSelect(['rating.id', 'rating.star'])
      .where('visaApplication.id = :id', { id });

    if (!isAdmin) {
      if (isAgency) {
        const agencyServices = await this.visaService.findByAgencyId(
          user.agency.id,
        );

        const agencyServiceIds = agencyServices.map((s) => s.id);
        if (agencyServiceIds.length > 0) {
          queryBuilder.andWhere(
            `
            visaApplication.serviceIds IS NULL OR
            array_length(visaApplication.serviceIds, 1) = 0 OR
            EXISTS (
              SELECT 1 FROM unnest(visaApplication.serviceIds) AS sid
              WHERE sid = ANY(:agencyServiceIds)
            )
        `,
            { agencyServiceIds },
          );
        }
      } else {
        queryBuilder.andWhere('visaApplication.user_id = :userId', {
          userId,
        });
      }
    }

    const visaApplication = await queryBuilder.getOne();

    if (!visaApplication) {
      throw new NotFoundException(
        visaApplicationError.VISA_APPLICATION_NOT_FOUND,
      );
    }

    if (isAgency && !isAdmin) {
      const agencyId = user.agency.id;
      const consultationRequestId = visaApplication.consultationRequest.id;

      const consultationRequest = await this.consultationRequestService.findOne(
        {
          where: { id: consultationRequestId, agency: { id: agencyId } },
        },
      );

      if (!consultationRequest) {
        throw new BadRequestException(
          visaApplicationError.INVALID_VISA_APPLICATION,
        );
      }
    }

    let paymentService: CreatePaymentServiceResponseDto = null;
    const consultationRequestId = visaApplication?.consultationRequest?.id;
    if (consultationRequestId) {
      paymentService = await this.paymentServices.getListConsultationServices(
        { user: user },
        consultationRequestId,
      );
    }

    let services: ServiceDto[] = [];
    if (visaApplication.serviceIds && visaApplication.serviceIds.length > 0) {
      services = await this.visaService.findByIds(visaApplication.serviceIds);
    }

    return {
      id: visaApplication.id,
      createdAt: visaApplication.createdAt,
      status: visaApplication.status,
      infoApplication: visaApplication.infoApplication,
      infoApplicationComment: visaApplication.infoApplicationComment,
      user: visaApplication.user,
      consultationRequest: visaApplication.consultationRequest,
      visaProgress: visaApplication.progresses,
      services,
      paymentService,
    };
  }

  async findAll(
    id: User['id'],
    queries: GetAllVisaApplicationRequest,
  ): Promise<Pagination<VisaApplication>> {
    const { limit, page } = queries;

    const user = await this.usersService.findOne({
      where: { id },
      relations: ['agency'],
    });

    const isAgency = user.role === UserRole.AGENCY;

    const queryBuilder = await this.visaApplicationRepo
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
      .skip((page - 1) * limit)
      .take(limit);

    if (isAgency) {
      queryBuilder.andWhere('agency.id = :agencyId', {
        agencyId: user.agency.id,
      });
    } else {
      queryBuilder.andWhere('visaApplication.user_id = :userId', {
        userId: id,
      });
    }

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async getDocuments(
    userId: User['id'],
    visaApplicationId: VisaApplication['id'],
  ) {
    return this.visaAttachmentFileService.getDocumentsForVisaApplication(
      userId,
      visaApplicationId,
    );
  }

  async downloadDocument(
    userId: number,
    visaApplicationId: number,
    documentId: number,
  ): Promise<{ signedUrl: string }> {
    return this.visaAttachmentFileService.generateDownloadUrlForDocument(
      userId,
      visaApplicationId,
      documentId,
    );
  }

  async createVisaApplicationFile(
    payload: CreateVisaAttachmentFileRequestDto,
    user: Pick<User, 'id' | 'role'>,
  ): Promise<{ message: string }> {
    return this.visaAttachmentFileService.create(payload, user);
  }

  async findVisaApplicationProgressById(
    userId: User['id'],
    id: number,
  ): Promise<VisaApplicationProgress[]> {
    const user = await this.usersService.findById(userId);

    const isAgency = user.role === UserRole.AGENCY;
    const isAdmin = user.role === UserRole.ADMIN;

    const visaApplication = await this.visaApplicationRepo.findOne({
      where: { id },
      relations: ['user', 'consultationRequest'],
    });

    if (!visaApplication) {
      throw new NotFoundException(
        visaApplicationError.VISA_APPLICATION_NOT_FOUND,
      );
    }

    if (!isAdmin) {
      if (!isAgency && visaApplication.user.id !== userId) {
        throw new BadRequestException(
          visaApplicationError.INVALID_VISA_APPLICATION,
        );
      }

      if (isAgency) {
        const agencyId = user.agency.id;
        const consultationRequestId = visaApplication.consultationRequest.id;

        const consultationRequest =
          await this.consultationRequestService.findOne({
            where: { id: consultationRequestId, agency: { id: agencyId } },
          });

        if (!consultationRequest) {
          throw new BadRequestException(
            visaApplicationError.INVALID_VISA_APPLICATION,
          );
        }
      }
    }

    return this.visaApplicationProgressRepo.find({
      where: { visaApplication: { id } },
      order: { createdAt: 'DESC' },
    });
  }

  async deleteAttachmentFile(
    user: Pick<User, 'id' | 'role'>,
    visaApplicationId: VisaApplication['id'],
    visaAttachmentFileId: VisaAttachmentFile['id'],
  ): Promise<void> {
    const visaApplication = await this.visaApplicationRepo.findOne({
      where: { id: visaApplicationId },
      relations: ['user', 'consultationRequest', 'consultationRequest.agency'],
    });

    if (!visaApplication) {
      throw new NotFoundException(
        visaApplicationError.VISA_APPLICATION_NOT_FOUND,
      );
    }

    if (user.role === UserRole.USER && visaApplication.user.id !== user.id) {
      throw new ForbiddenException();
    }

    if (user.role === UserRole.AGENCY) {
      const existingUser = await this.usersService.findOne({
        where: { id: user.id },
        relations: ['agency'],
      });
      const agencyId = visaApplication.consultationRequest?.agency.id;
      if (!agencyId || agencyId !== existingUser.agency.id) {
        throw new ForbiddenException();
      }
    }

    await this.visaAttachmentFileService.deleteAttachmentFile(
      user,
      visaAttachmentFileId,
    );
  }

  async createCommentInfoApplication(
    user: Pick<User, 'id' | 'role'>,
    visaApplicationId: number,
    payload: InfoApplicationCommentRequestDto,
  ): Promise<void> {
    const visaApplication = await this.visaApplicationRepo.findOne({
      where: { id: visaApplicationId },
      relations: ['consultationRequest', 'consultationRequest.agency'],
    });

    if (!visaApplication) {
      throw new NotFoundException(
        visaApplicationError.VISA_APPLICATION_NOT_FOUND,
      );
    }

    const existingUser = await this.usersService.findOne({
      where: { id: user.id },
      relations: ['agency'],
    });

    const agencyId = visaApplication.consultationRequest?.agency.id;

    if (!agencyId || agencyId !== existingUser.agency.id) {
      throw new ForbiddenException();
    }

    const infoApplicationComment: InfoApplicationCommentDto =
      visaApplication.infoApplicationComment || {};

    const updatedInfoApplicationComment =
      this.visaApplicationHelper.handleUpdateVisaApplicationComment(
        infoApplicationComment,
        payload,
      );

    await this.visaApplicationRepo.update(
      { id: visaApplicationId },
      { infoApplicationComment: updatedInfoApplicationComment },
    );
  }
}
