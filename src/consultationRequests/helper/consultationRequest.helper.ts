import { CreateNotificationDto } from 'src/notifications/dto/CreateNotification.dto';
import { ConsultationRequest } from '../entities/consultationRequest.entity';
import { ConsultationRequestStatus } from '../types/consultationRequest.type';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { consultationRequestsErrorMessages } from '../consultationRequests.error';
import { notificationMessage } from 'src/utils/common';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { omit } from 'lodash';
import { UserRole } from 'src/users/types/user.type';
import { SortOrder } from 'src/common/dto/paginateRequest.dto';

type Notification = { title: string; content: string };

export class ConsultationRequestHelper {
  private static readonly statusToMessageMap: Record<
    ConsultationRequestStatus,
    Notification
  > = {
    [ConsultationRequestStatus.PENDING]: notificationMessage.sendNewRequest,
    [ConsultationRequestStatus.CANCELLED]: notificationMessage.cancelRequest,
    [ConsultationRequestStatus.ACCEPTED]: notificationMessage.acceptedRequest,
    [ConsultationRequestStatus.REJECTED]: notificationMessage.rejectedRequest,
    [ConsultationRequestStatus.PROCESSING]:
      notificationMessage.processingRequest,
    [ConsultationRequestStatus.COMPLETED]: notificationMessage.completedRequest,
    [ConsultationRequestStatus.FINISHED]: notificationMessage.finishedRequest,
    [ConsultationRequestStatus.REVIEWED]: notificationMessage.reviewedRequest,
  };

  async createNotificationConsultation(
    newStatus: ConsultationRequestStatus,
  ): Promise<Notification | null> {
    return ConsultationRequestHelper.statusToMessageMap[newStatus] ?? null;
  }

  async handleUserUpdateStatusRequest(
    req,
    request: ConsultationRequest,
    status: ConsultationRequestStatus,
  ): Promise<{ data: CreateNotificationDto; email: string }> {
    const notification = await this.createNotificationConsultation(status);

    const data: CreateNotificationDto = {
      authorId: req.user.id,
      receiverId: request.agency.user.id,
      title: notification.title,
      content: notification.content,
      status: NotificationStatusType.SUCCESS,
      data: {
        consultationRequest: omit(request, ['user', 'agency']),
      },
    };

    return { data, email: request.agency.user.email };
  }

  async handleAgencyUpdateStatusRequest(
    req,
    request: ConsultationRequest,
    status: ConsultationRequestStatus,
  ): Promise<{ data: CreateNotificationDto; email: string }> {
    if (status === ConsultationRequestStatus.CANCELLED) {
      throw new ForbiddenException(
        consultationRequestsErrorMessages.AGENCY_NOT_CANCEL_REQUEST,
      );
    }

    const notification = await this.createNotificationConsultation(status);

    const data: CreateNotificationDto = {
      authorId: req.user.id,
      receiverId: request.user.id,
      title: notification.title,
      content: notification.content,
      status: NotificationStatusType.SUCCESS,
      data: {
        consultationRequest: omit(request, ['user', 'agency']),
      },
    };

    return { data, email: request.user.email };
  }

  async handleCheckStatusRequest(
    req,
    request: ConsultationRequest,
    status: ConsultationRequestStatus,
  ): Promise<void> {
    const userRole = req.user.role;
    const isUser = userRole === UserRole.USER;
    const isAgency = userRole === UserRole.AGENCY;
    const currentStatus = request.status;

    // 2. Current status must not be REJECTED or CANCELLED
    if (
      currentStatus === ConsultationRequestStatus.REJECTED ||
      currentStatus === ConsultationRequestStatus.CANCELLED
    ) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.REQUEST_HAS_ALREADY_BEEN_REJECTED_OR_CANCELLED,
      );
    }

    // 3. Cannot update to a lower or same status
    if (status === currentStatus) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.CANNOT_UPDATE_STATUS,
      );
    }

    const statusOrder: Record<ConsultationRequestStatus, number> = {
      PENDING: 1,
      CANCELLED: 2,
      ACCEPTED: 3,
      REJECTED: 4,
      PROCESSING: 5,
      COMPLETED: 6,
      FINISHED: 7,
      REVIEWED: 8,
    };

    if (statusOrder[status] < statusOrder[currentStatus]) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.CANNOT_UPDATE_STATUS,
      );
    }

    // 4. AGENCY is not allowed to cancel the request
    if (status === ConsultationRequestStatus.CANCELLED && isAgency) {
      throw new ForbiddenException(
        consultationRequestsErrorMessages.AGENCY_NOT_CANCEL_REQUEST,
      );
    }

    // 5. USER is not allowed to ACCEPT or REJECT the request
    if (
      (status === ConsultationRequestStatus.ACCEPTED ||
        status === ConsultationRequestStatus.REJECTED) &&
      isUser
    ) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    }

    // 6. USER is not allowed to mark the request as COMPLETED
    if (status === ConsultationRequestStatus.COMPLETED && isUser) {
      throw new BadRequestException(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    }

    // 7. Validate transition to FINISHED status
    if (status === ConsultationRequestStatus.FINISHED) {
      const isInvalidCurrentStatus =
        currentStatus !== ConsultationRequestStatus.ACCEPTED &&
        currentStatus !== ConsultationRequestStatus.COMPLETED;

      if (isAgency || isInvalidCurrentStatus) {
        throw new BadRequestException(
          consultationRequestsErrorMessages.REQUEST_HAS_ALREADY_BEEN_PROCESSING,
        );
      }
    }
  }

  applyConsultationSort(qb, sortBy?: string, sortOrder?: SortOrder) {
    const validSortFields = [
      'id',
      'fullName',
      'location',
      'status',
      'travelDate',
      'createdAt',
      'updatedAt',
    ];

    if (sortBy && sortOrder) {
      if (!validSortFields.includes(sortBy)) {
        throw new BadRequestException(
          consultationRequestsErrorMessages.INVALID_SORT_FIELD,
        );
      }

      qb.orderBy(`consultation.${sortBy}`, sortOrder);
      return qb;
    }

    qb.orderBy('sort_status', SortOrder.ASC);
    qb.addOrderBy('consultation.createdAt', SortOrder.DESC);
    return qb;
  }
}
