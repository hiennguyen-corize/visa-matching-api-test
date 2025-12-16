import { formatMailContent } from 'src/config/mail.config';
import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';
import { startOfLocalDay } from 'src/utils/getDate';
import { GetMailContentPaymentService } from '../dto/getPaymentServicesDueDayResponse.dto';

const msPerDay = 24 * 60 * 60 * 1000;
const MAIL_BATCH_SIZE = 20;

export const REMAINING_DAYS = {
  ONE_DAY: 1,
  DUE_TODAY: 0,
  OVERDUE: -1,
} as const;

export type RemainingDays =
  (typeof REMAINING_DAYS)[keyof typeof REMAINING_DAYS];

type MailContent = (
  serviceName: string,
  mailContentList: GetMailContentPaymentService,
) => string;

export class PaymentServiceHelper {
  private static readonly mailTemplates: Record<RemainingDays, MailContent> = {
    [REMAINING_DAYS.ONE_DAY]: (serviceName, mailContentList) =>
      formatMailContent(mailContentList.oneDayLeft, {
        serviceName,
      }),

    [REMAINING_DAYS.DUE_TODAY]: (serviceName, mailContentList) =>
      formatMailContent(mailContentList.today, {
        serviceName,
      }),
    [REMAINING_DAYS.OVERDUE]: (serviceName, mailContentList) =>
      formatMailContent(mailContentList.expired, {
        serviceName,
      }),
  };

  private static toRemainingDays(numberOfDays: number): RemainingDays | null {
    if (
      numberOfDays === REMAINING_DAYS.ONE_DAY ||
      numberOfDays === REMAINING_DAYS.DUE_TODAY ||
      numberOfDays === REMAINING_DAYS.OVERDUE
    ) {
      return numberOfDays;
    }
    return null;
  }

  shouldCheckDueDate(status: PaymentServiceStatus) {
    return (
      status === PaymentServiceStatus.PENDING ||
      status === PaymentServiceStatus.FAILED
    );
  }

  getRemainingDays(dueDate: Date, now = new Date()): number {
    const due = startOfLocalDay(new Date(dueDate));
    const today = startOfLocalDay(now);

    return Math.floor((due.getTime() - today.getTime()) / msPerDay);
  }

  isRemindDay(dueDate: Date): boolean {
    const remainingDays = this.getRemainingDays(dueDate);

    return (
      remainingDays === REMAINING_DAYS.ONE_DAY ||
      remainingDays === REMAINING_DAYS.DUE_TODAY ||
      remainingDays === REMAINING_DAYS.OVERDUE
    );
  }

  getMailContentPaymentService(
    dueDate: Date,
    serviceName: string,
    mailContentList: GetMailContentPaymentService,
  ): string | null {
    const remainingDays = this.getRemainingDays(dueDate);

    const key = PaymentServiceHelper.toRemainingDays(remainingDays);

    if (key === null) {
      return null;
    }

    return PaymentServiceHelper.mailTemplates[key](
      serviceName,
      mailContentList,
    );
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      result.push(array.slice(i, i + chunkSize));
    }
    return result;
  }

  async sendMailInBatches<T>(
    items: T[],
    sendMail: (item: T) => Promise<void>,
  ): Promise<void> {
    const chunks = this.chunkArray(items, MAIL_BATCH_SIZE);

    for (const batch of chunks) {
      const mailPromises = batch.map((item) => sendMail(item));
      await Promise.allSettled(mailPromises);
    }
  }
}
