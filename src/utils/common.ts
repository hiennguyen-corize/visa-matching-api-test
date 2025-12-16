import { HttpStatus } from '@nestjs/common';
import {
  MAIL_CONTENT_NAME,
  SUBJECT_MAIL_NAME,
} from 'src/config/payment.config';
import { System } from 'src/system/entities/system.entity';

export const successMessage = { status: HttpStatus.OK, message: 'SUCCESS' };

export const notificationMessage = {
  sendNewRequest: {
    title: 'NEW_CONSULTATION_REQUEST',
    content: 'USER_HAVE_SENT_A_NEW_REQUEST',
  },
  cancelRequest: {
    title: 'CANCELLED_CONSULTATION_REQUEST',
    content: 'USER_HAVE_CANCELLED_THE_REQUEST',
  },
  acceptedRequest: {
    title: 'ACCEPTED_CONSULTATION_REQUEST',
    content: 'AGENCY_HAVE_ACCEPTED_YOUR_REQUEST',
  },
  rejectedRequest: {
    title: 'REJECTED_CONSULTATION_REQUEST',
    content: 'AGENCY_HAVE_REJECTED_YOUR_REQUEST',
  },
  processingRequest: {
    title: 'PROCESSING_CONSULTATION_REQUEST',
    content: 'CONSULTATION_REQUEST_HAS_BEEN_PROCESSING',
  },
  completedRequest: {
    title: 'COMPLETED_CONSULTATION_REQUEST',
    content: 'CONSULTATION_REQUEST_HAS_BEEN_COMPLETED',
  },
  finishedRequest: {
    title: 'FINISHED_CONSULTATION_REQUEST',
    content: 'CONSULTATION_REQUEST_HAS_BEEN_FINISHED',
  },
  reviewedRequest: {
    title: 'REVIEWED_CONSULTATION_REQUEST',
    content: 'CONSULTATION_REQUEST_HAS_BEEN_REVIEWED',
  },
};

export const conversations = {
  title: 'CONVERSATION_RESOLVES_A_CONSULTATION_REQUEST',
};

export const rawBodyBuffer = (req, res, buf, encoding) => {
  if (buf && buf.length) {
    req.rawBody = buf.toString(encoding || 'utf8');
  }
};

export const isNegativeOrNotNumber = (value: string): boolean => {
  const num = Number(value);

  if (isNaN(num)) {
    return true;
  }

  return num < 0;
};

export const getSystemMail = ({
  system,
}: {
  system: System[];
}): Record<string, Record<string, string>> => {
  const parseSafe = (v: string): Record<string, string> => {
    try {
      return JSON.parse(v);
    } catch {
      return {};
    }
  };

  const result = {
    subjectMailSystem: {} as Record<string, string>,
    mailContentSystem: {} as Record<string, string>,
  };

  const subjectMailSystemExist = system.find(
    (s) => s.key === SUBJECT_MAIL_NAME,
  );
  const mailContentSystemExist = system.find(
    (s) => s.key === MAIL_CONTENT_NAME,
  );

  if (subjectMailSystemExist) {
    result.subjectMailSystem = parseSafe(subjectMailSystemExist.value);
  }

  if (mailContentSystemExist) {
    result.mailContentSystem = parseSafe(mailContentSystemExist.value);
  }

  return result;
};

/**
 * Generate a random 6-character password with letters and numbers
 * @returns A string containing 6 random alphanumeric characters
 */
export const generatePassword = (): string => {
  const characters =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let password = '';
  for (let i = 0; i < 6; i++) {
    password += characters.charAt(
      Math.floor(Math.random() * characters.length),
    );
  }

  return password;
};

/**
 * Get current month and year in M-YYYY format
 * @returns A string containing current month and year (e.g., "1-2025")
 */
export const getCurrentMonthYear = (): string => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  return `${month}-${year}`;
};
