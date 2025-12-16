import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { PaymentServices } from 'src/paymentServices/paymentServices.service';
import { logger } from 'src/config/logger.config';
import { cronjobConfig } from 'src/config/cronjob.config';
import { PaymentsService } from 'src/payments/payments.service';

const CRON_TIME_REMIND_PAYMENT =
  process.env.CRON_REMIND_PAYMENT_DUE_DATE ||
  cronjobConfig.CRON_TIME_REMIND_PAYMENT;
const timeZone = process.env.TIME_ZONE || cronjobConfig.timeZone;

const CRON_TIME_TRANSFER =
  process.env.CRON_CHECK_TRANSFER_DUE_DATE ||
  cronjobConfig.CRON_CHECK_TRANSFER_DUE_DATE;

@Injectable()
export class TaskScheduleService {
  constructor(
    private readonly paymentServices: PaymentServices,
    private readonly paymentsServices: PaymentsService,
  ) {}

  @Cron(CRON_TIME_REMIND_PAYMENT, {
    name: 'remind-payment-service',
    timeZone,
  })
  async sendRemindPaymentServiceMail() {
    try {
      logger.info(`[REMIND_PAYMENT] Start to remind payment service`);

      const result = await this.paymentServices.sendMailRemindPaymentService();

      const message = `"Completed to send ${result?.length || 0} email to remind payment service"`;

      logger.info(
        `cronjob=REMIND_PAYMENT status=success time=${new Date().toISOString()} message=${message}`,
      );
    } catch (error) {
      logger.error(
        `cronjob=REMIND_PAYMENT status=error time=${new Date().toISOString()} message="${error.message}"`,
      );
      throw error;
    }
  }

  @Cron(CRON_TIME_TRANSFER, {
    name: 'auto-transfer',
    timeZone,
  })
  async autoTransferToAgency() {
    try {
      logger.info(`[AUTO_TRANSFER] Start to transfer to agency`);

      await this.paymentsServices.autoTransferToAgency();

      logger.info(
        `cronjob=AUTO_TRANSFER status=success time=${new Date().toISOString()} message="Completed to transfer"`,
      );
    } catch (error) {
      logger.error(
        `cronjob=AUTO_TRANSFER status=error time=${new Date().toISOString()} message="${error.message}"`,
      );
      throw error;
    }
  }
}
