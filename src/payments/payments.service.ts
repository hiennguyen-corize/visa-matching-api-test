import {
  CheckPaymentServiceHelper,
  LIMIT_TRANSFERS,
} from './helper/CheckPaymentService.helper';
import {
  HttpException,
  HttpStatus,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import Stripe from 'stripe';
import { CreateCheckoutLinkRequestDto } from './dto/CreateCheckoutLinkRequest.dto';
import { User } from 'src/users/entities/user.entity';
import { PaymentValidateHelper } from './helper/PaymentValidate.helper';
import { StripeCustomerService } from 'src/stripeCustomer/stripeCustomer.service';
import {
  CAPTURE_METHOD,
  CAPTURE_METHOD_NAME,
  COMMISSION_RATE,
  COMMISSION_RATE_NAME,
  CURRENCY,
  CURRENCY_NAME,
  MODE_PAYMENT,
  MODE_PAYMENT_NAME,
  PAYMENT_METHODS,
  PAYMENT_METHODS_NAME,
} from 'src/config/payment.config';
import { PaymentServices } from 'src/paymentServices/paymentServices.service';
import { paymentsErrorMessages } from './payments.error';
import { successMessage } from 'src/utils/common';
import { PaymentResultStatus } from 'src/paymentServices/types/paymentService.type';
import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';
import { logger } from 'src/config/logger.config';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';
import Decimal from 'decimal.js';
import { CreatePaymentRefundsDto } from './dto/CreatePaymentRefunds.dto';

import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import pLimit from 'p-limit';
import { CENT_RATE } from 'src/utils/constants';
interface RawBodyRequest extends Request {
  rawBody: Buffer;
}

@Injectable()
export class PaymentsService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  constructor(
    private readonly stripeCustomerService: StripeCustomerService,
    private readonly paymentServices: PaymentServices,
    private readonly paymentValidateHelper: PaymentValidateHelper,
    private readonly checkPaymentServiceHelper: CheckPaymentServiceHelper,
    private readonly systemAdminService: SystemAdminService,
  ) {}

  async createCheckoutLink(
    data: CreateCheckoutLinkRequestDto,
    req: { user: User },
  ): Promise<string> {
    if (process.env.NODE_ENV === 'test') {
      return;
    }
    const user = req.user;
    const { serviceIds, consultationId } = data;

    await this.paymentValidateHelper.validateExistingServices(
      consultationId,
      serviceIds,
    );

    await this.paymentValidateHelper.validateServicePaid(
      consultationId,
      serviceIds,
    );

    const customer = await this.stripeCustomerService.findOrCreateCustomer({
      user_id: user.id,
      email: user.email,
      name: user.fullName,
    });

    const agencyStripeAccountId =
      await this.paymentValidateHelper.checkStripeAccountExists(consultationId);

    const getListPaymentServices =
      await this.paymentServices.getListConsultationServices(
        req,
        consultationId,
        serviceIds,
      );

    const isValidServiceStatus =
      getListPaymentServices?.status === PaymentServiceStatus.FAILED ||
      getListPaymentServices?.status === PaymentServiceStatus.PENDING;

    if (!isValidServiceStatus) {
      throw new BadRequestException(
        paymentsErrorMessages.PAYMENT_IS_PROCESSING,
      );
    }

    const system = await this.systemAdminService.getSystem();
    const systemCommissionRate = system?.find(
      (s) => s.key === COMMISSION_RATE_NAME,
    );
    const systemCurrency = system?.find((s) => s.key === CURRENCY_NAME);
    const systemPaymentMethods = system?.find(
      (s) => s.key === PAYMENT_METHODS_NAME,
    );
    const systemModePayment = system?.find((s) => s.key === MODE_PAYMENT_NAME);
    const systemCaptureMethod = system?.find(
      (s) => s.key === CAPTURE_METHOD_NAME,
    );

    const commissionRate =
      Number(systemCommissionRate?.value) || COMMISSION_RATE;

    const lineItems = getListPaymentServices.services.map((service) => ({
      price_data: {
        currency: systemCurrency?.value || CURRENCY,
        unit_amount: Number(new Decimal(service.fixedPrice).mul(CENT_RATE)),
        product_data: {
          name: service.name,
        },
      },
      quantity: 1,
    }));

    const paymentMethods = (systemPaymentMethods?.value ||
      PAYMENT_METHODS) as Stripe.Checkout.SessionCreateParams.PaymentMethodType;
    const modePayment = (systemModePayment?.value ||
      MODE_PAYMENT) as Stripe.Checkout.SessionCreateParams.Mode;
    const captureMethod = (systemCaptureMethod?.value ||
      CAPTURE_METHOD) as Stripe.Checkout.SessionCreateParams.PaymentIntentData.CaptureMethod;

    const dataPayment: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: [paymentMethods],
      customer: customer.stripe_customer_id,
      line_items: lineItems,
      mode: modePayment,
      success_url: process.env.STRIPE_SUCCESS_URL!,
      cancel_url: process.env.STRIPE_CANCEL_URL!,
      payment_intent_data: {
        application_fee_amount: Math.floor(
          Number(
            new Decimal(getListPaymentServices.totalAmount).mul(commissionRate),
          ),
        ),
        transfer_data: {
          destination: agencyStripeAccountId,
        },
        capture_method: captureMethod,
        metadata: {
          consultation_id: consultationId,
          agency_stripe_account_id: agencyStripeAccountId,
          agency_id: getListPaymentServices.agencyId,
          user_id: user.id,
          visa_application_id: getListPaymentServices.visaApplicationId,
          amount: getListPaymentServices.totalAmount,
          service_id: getListPaymentServices.services[0].id,
          service_name: getListPaymentServices.services[0].name,
          service_price: getListPaymentServices.services[0].fixedPrice,
          payment_service_id:
            getListPaymentServices.services[0].paymentServiceId,
        },
      },
    };

    if (process.env.NODE_ENV === 'test') {
      return '';
    }

    const session = await this.stripe.checkout.sessions.create(dataPayment);

    return session.url;
  }

  async handleWebhook(signature: string, req: Request) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event: Stripe.Event;

    const buf = (req as RawBodyRequest).rawBody;
    logger.error(`[BUF] - {payment/webhook} - ${buf}`);
    try {
      event = this.stripe.webhooks.constructEvent(
        buf,
        signature,
        webhookSecret,
      );

      logger.error(`[Event] - {payment/webhook} - ${event}`);
    } catch (error) {
      logger.error(`[POST] - {payment/webhook} - ${error}`);
      throw new HttpException(
        paymentsErrorMessages.INVALID_SIGNATURE,
        HttpStatus.BAD_REQUEST,
      );
    }

    const eventType: PaymentResultStatus = event.type as PaymentResultStatus;

    const paymentIntent = event.data.object as Stripe.Charge;
    const paymentServiceId = paymentIntent.metadata.payment_service_id;
    const stripePaymentIntentId = paymentIntent.id;

    const statusMap: Record<PaymentResultStatus, PaymentServiceStatus> = {
      [PaymentResultStatus.SUCCESS]: PaymentServiceStatus.COMPLETED,
      [PaymentResultStatus.HOLD]: PaymentServiceStatus.HOLD,
      [PaymentResultStatus.CANCEL]: PaymentServiceStatus.CANCEL,
      [PaymentResultStatus.FAILED]: PaymentServiceStatus.FAILED,
    };

    const newStatus = statusMap[eventType];

    if (newStatus) {
      await this.paymentServices.updatePaymentServiceStatusFromStripe(
        Number(paymentServiceId),
        {
          stripePaymentIntentId: (stripePaymentIntentId as string) || '',
          status: newStatus,
        },
      );
    }

    return successMessage;
  }

  async createRefunds({ paymentServiceId }: CreatePaymentRefundsDto) {
    const paymentService =
      await this.paymentServices.findById(paymentServiceId);

    if (paymentService.status !== PaymentServiceStatus.HOLD) {
      throw new BadRequestException(
        paymentsErrorMessages.INVALID_REFUND_AMOUNT,
      );
    }
    try {
      await this.stripe.paymentIntents.cancel(
        paymentService.stripePaymentIntentId,
      );

      await this.paymentServices.updatePaymentServiceStatusFromStripe(
        paymentServiceId,
        {
          stripePaymentIntentId: paymentService.stripePaymentIntentId,
          status: PaymentServiceStatus.CANCEL,
        },
      );
    } catch (error) {
      logger.error(`[POST] - {payment/refunds} - ${error.message || error}`);
      throw new HttpException(
        paymentsErrorMessages.REFUNDS_ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async autoTransferToAgency() {
    const autoTransferDays =
      await this.checkPaymentServiceHelper.getAutoTransferDays();

    const completedConsultations =
      await this.checkPaymentServiceHelper.getListCompletedConsultation();

    if (completedConsultations.length === 0) {
      logger.info('[AUTO_TRANSFER] No completed consultations found');
      return;
    }

    const toCapture: PaymentService[] = [];

    for (const consultation of completedConsultations) {
      const daysSinceUpdate =
        this.checkPaymentServiceHelper.calculateDaysSinceUpdate(
          consultation.updatedAt,
        );

      const isAutoTransfer = this.checkPaymentServiceHelper.isAutoTransferDue(
        daysSinceUpdate,
        autoTransferDays,
      );

      if (!isAutoTransfer) {
        logger.info(
          `[AUTO_TRANSFER] Consultation ${consultation.id} only ${daysSinceUpdate} days old, skipping`,
        );
        continue;
      }

      const holdPaymentServices =
        await this.checkPaymentServiceHelper.getHoldPaymentServices(
          consultation.id,
        );

      if (holdPaymentServices.length === 0) {
        logger.info(
          `[AUTO_TRANSFER] Consultation ${consultation.id} has no HOLD payment services`,
        );
        continue;
      }

      toCapture.push(...holdPaymentServices);
    }

    const limit = pLimit(LIMIT_TRANSFERS);
    await Promise.allSettled(
      toCapture.map((paymentService) =>
        limit(() => this.capturePayment(paymentService)),
      ),
    );
  }

  private async capturePayment(paymentService: PaymentService): Promise<void> {
    const paymentIntentId = paymentService.stripePaymentIntentId;

    try {
      await this.stripe.paymentIntents.capture(paymentIntentId);
    } catch (error) {
      logger.error(
        `[AUTO_TRANSFER] Failed to capture payment ${paymentIntentId}: ${error.message}`,
      );
    }
  }
}
