import { NotificationsService } from 'src/notifications/notifications.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateComplaintRequestDto } from './dto/createComplaintRequest.dto';
import { Complaint } from './entities/complaint.entity';
import { Brackets, DeepPartial, Repository } from 'typeorm';
import { ConsultationRequestsService } from 'src/consultationRequests/consultationRequests.service';
import { InjectRepository } from '@nestjs/typeorm';
import { UsersService } from 'src/users/user.service';
import { complaintsErrorMessages } from './complaints.error';
import { complaintNotificationMessages } from './types/complaintNotification';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { omit } from 'lodash';
import { MailService } from 'src/mails/mail.service';
import {
  formatMailStatus,
  linksForMail,
  mailComplaintContent,
  subjectComplaintMail,
} from 'src/config/mail.config';
import { NotificationType } from 'src/notifications/types/notificationType.type';
import { GetAllComplaintsRequestDto } from './dto/getAllComplaintsRequest.dto';
import { Pagination } from 'nestjs-typeorm-paginate';
import { paginateItems } from 'src/utils/paginate.util';
import { plainToInstance } from 'class-transformer';
import { UpdateStatusComplaintRequestDto } from './dto/updateStatusComplaintRequest.dto';
import { ComplaintHelper } from './helper/complaint.helper';
import { CreateResponseComplaintRequestDto } from './dto/createResponseComplaintRequest.dto';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';

@Injectable()
export class ComplaintsService {
  constructor(
    @InjectRepository(Complaint)
    private readonly complaintRepository: Repository<Complaint>,
    private readonly consultationServices: ConsultationRequestsService,
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
    private readonly mailService: MailService,
    private readonly complaintHelper: ComplaintHelper,
  ) {}
  async create(req, payload: CreateComplaintRequestDto): Promise<void> {
    const { description, consultationId } = payload;

    const admins = await this.usersService.getListAdmins();

    if (!admins?.length) {
      throw new NotFoundException(complaintsErrorMessages.ADMIN_NOT_FOUND);
    }

    const consultationRequest = await this.consultationServices.findById(
      req,
      consultationId,
    );

    const existedComplaint = await this.complaintRepository.findOne({
      where: { consultationRequest: { id: consultationId } },
    });

    if (existedComplaint) {
      throw new BadRequestException(
        complaintsErrorMessages.COMPLAINT_HAS_BEEN_EXISTED,
      );
    }

    const data: DeepPartial<Complaint> = {
      description,
      consultationRequest,
    };

    const newComplaint = this.complaintRepository.create(data);
    await this.complaintRepository.save(newComplaint);

    const notificationData = {
      authorId: req.user.id,
      receiverId: admins[0].id,
      title: complaintNotificationMessages.newComplaint.title,
      content: complaintNotificationMessages.newComplaint.content,
      type: NotificationType.ADMIN,
      status: NotificationStatusType.INFO,
      data: {
        consultationRequest: omit(consultationRequest, [
          'user',
          'agency',
          'visaType',
        ]),
      },
    };

    const mailData: SendDynamicMailRequestDto = {
      to: admins[0].email,
      content: mailComplaintContent.newComplaint,
      viewLink: linksForMail.sendNewComplaint,
      subject: subjectComplaintMail.newComplaint,
    };

    await Promise.all([
      this.notificationsService.create(notificationData),

      this.mailService.sendDynamicMail(mailData),
    ]);
  }

  async findAll(
    payload: GetAllComplaintsRequestDto,
  ): Promise<Pagination<Complaint>> {
    const { page, limit, status } = payload;

    const queryBuilder = this.complaintRepository
      .createQueryBuilder('complaint')
      .leftJoin('complaint.consultationRequest', 'consultation')
      .leftJoin('consultation.user', 'user')
      .addSelect([
        'complaint.description',
        'complaint.status',
        'consultation.id',
      ])
      .addSelect([
        'user.avatar',
        'user.userName',
        'user.fullName',
        'user.email',
      ])
      .andWhere(
        new Brackets((qb) => {
          if (status) {
            qb.andWhere('complaint.status = :status', { status });
          }
        }),
      )
      .orderBy('complaint.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async findById(id: Complaint['id']): Promise<Complaint> {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
      relations: ['consultationRequest'],
    });

    if (!complaint) {
      throw new NotFoundException(complaintsErrorMessages.COMPLAINT_NOT_FOUND);
    }

    return plainToInstance(Complaint, complaint);
  }

  async findByConsultationId(
    req,
    consultationId: ConsultationRequest['id'],
  ): Promise<Complaint> {
    await this.consultationServices.findById(req, consultationId);

    const complaint = await this.complaintRepository.findOne({
      where: {
        consultationRequest: { id: consultationId },
      },
    });

    if (!complaint) {
      throw new NotFoundException(complaintsErrorMessages.COMPLAINT_NOT_FOUND);
    }

    return plainToInstance(Complaint, complaint);
  }

  async updateStatus(
    req,
    id: Complaint['id'],
    payload: UpdateStatusComplaintRequestDto,
  ): Promise<void> {
    const { status } = payload;

    const complaint = await this.findById(id);

    if (status === complaint.status) {
      throw new BadRequestException(
        complaintsErrorMessages.UPDATED_THE_SAME_STATUS,
      );
    }

    const notificationContent =
      await this.complaintHelper.createNotificationComplaint(status);

    const notificationData = {
      authorId: req.user.id,
      receiverId: complaint.consultationRequest.user.id,
      title: notificationContent.title,
      content: notificationContent.content,
      type: NotificationType.ADMIN,
      status: NotificationStatusType.SUCCESS,
      data: {
        consultationRequest: omit(complaint.consultationRequest, [
          'user',
          'agency',
          'visaType',
        ]),
      },
    };

    await Promise.all([
      this.complaintRepository.update(id, { status }),
      this.notificationsService.create(notificationData),
    ]);

    const content = `Your complaint has been ${formatMailStatus(status)}`;

    const mailData: SendDynamicMailRequestDto = {
      to: complaint.consultationRequest.user.email,
      content,
      viewLink: linksForMail.updateStatusComplaint,
      subject: subjectComplaintMail.responseComplaint,
    };

    await this.mailService.sendDynamicMail(mailData);
  }

  async sendResponseComplaint(
    id: Complaint['id'],
    payload: CreateResponseComplaintRequestDto,
  ): Promise<void> {
    const { description } = payload;

    const complaint = await this.findById(id);

    const mailData: SendDynamicMailRequestDto = {
      to: complaint.consultationRequest.user.email,
      content: description,
      viewLink: linksForMail.responseComplaint,
      subject: subjectComplaintMail.responseComplaint,
    };

    await this.mailService.sendDynamicMail(mailData);
  }
}
