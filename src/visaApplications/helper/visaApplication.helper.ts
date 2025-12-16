import { BadRequestException } from '@nestjs/common';
import { VisaApplicationStatus } from '../types/visaApplication.type';
import { VisaApplication } from '../entities/visaApplication.entity';
import { visaApplicationError } from '../visaApplication.error';
import { VisaApplicationNotificationMessage as notificationMessage } from '../types/visaApplicationNotiMessage';
import {
  InfoApplicationCommentDto,
  infoApplicationFields,
} from '../dto/infoApplicationComment.dto';
import { InfoApplicationCommentRequestDto } from '../dto/infoApplicationCommentRequest.dto';

type StatusConfig = {
  allowedFrom: VisaApplicationStatus[];
  notification: { title: string; content: string };
};

const statusTransitionMap: Record<VisaApplicationStatus, StatusConfig> = {
  [VisaApplicationStatus.READY]: {
    allowedFrom: [VisaApplicationStatus.READY],
    notification: notificationMessage.readyVisaApplication,
  },

  [VisaApplicationStatus.ADMINISTRATIVE_PROCESSING]: {
    allowedFrom: [VisaApplicationStatus.READY, VisaApplicationStatus.UPDATED],
    notification: notificationMessage.adminProcessingVisaApplication,
  },

  [VisaApplicationStatus.ADDITIONAL_DOCUMENTS_REQUIRED]: {
    allowedFrom: [
      VisaApplicationStatus.READY,
      VisaApplicationStatus.UPDATED,
      VisaApplicationStatus.ADMINISTRATIVE_PROCESSING,
    ],
    notification: notificationMessage.additionalVisaApplication,
  },

  [VisaApplicationStatus.UPDATED]: {
    allowedFrom: [VisaApplicationStatus.ADDITIONAL_DOCUMENTS_REQUIRED],
    notification: notificationMessage.updatedVisaApplication,
  },

  [VisaApplicationStatus.ISSUED]: {
    allowedFrom: [VisaApplicationStatus.ADMINISTRATIVE_PROCESSING],
    notification: notificationMessage.issuedVisaApplication,
  },

  [VisaApplicationStatus.REFUSED]: {
    allowedFrom: [VisaApplicationStatus.ADMINISTRATIVE_PROCESSING],
    notification: notificationMessage.refusedVisaApplication,
  },

  [VisaApplicationStatus.PENDING]: {
    allowedFrom: [],
    notification: { title: '', content: '' },
  },
};

export class VisaApplicationHelper {
  async handleCheckVisaApplicationStatus(
    visaApplication: VisaApplication,
    newStatus: VisaApplicationStatus,
  ) {
    const config = statusTransitionMap[newStatus];

    if (!config || !config.allowedFrom.includes(visaApplication.status)) {
      throw new BadRequestException(
        visaApplicationError.VISA_APPLICATION_STATUS_INVALID,
      );
    }

    return config.notification;
  }

  handleUpdateVisaApplicationComment(
    existingComment: InfoApplicationCommentDto,
    payload: InfoApplicationCommentRequestDto,
  ): InfoApplicationCommentDto {
    const updatedInfoApplicationComment: InfoApplicationCommentDto = {};

    infoApplicationFields.forEach((field) => {
      const newValue = payload[field];

      if (newValue) {
        updatedInfoApplicationComment[field] = [
          ...(existingComment[field] || []),
          {
            comment: newValue,
            createdAt: new Date(),
          },
        ];
      } else {
        updatedInfoApplicationComment[field] = existingComment[field];
      }
    });

    return updatedInfoApplicationComment;
  }

  handleGetListCommentVisaApplication(
    infoApplication?: object,
    infoApplicationComment?: InfoApplicationCommentRequestDto,
  ): string {
    const infoApp = infoApplication ?? {};
    const commentEntries = Object.entries(infoApplicationComment ?? {});

    return commentEntries
      .filter(([, value]) => value != null && value !== '')
      .map(([field, comment]) => {
        const originalValue = (infoApp as unknown)[field] ?? field;
        return `${originalValue}: ${comment}`;
      })
      .join('\n');
  }
}
