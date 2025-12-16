import { BadRequestException, Injectable } from '@nestjs/common';
import Stripe from 'stripe';

import { GetStripeIntentsRequestDto } from '../dto/GetStripeIntentsRequest.dto';
import { logger } from 'src/config/logger.config';
import { stripeError } from '../stripe.error';

@Injectable()
export class AdminStripeService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  constructor() {}

  async getAllPaymentIntents(query: GetStripeIntentsRequestDto) {
    const { limit, startingAfter } = query;

    try {
      const res = await this.stripe.paymentIntents.list({
        limit,
        starting_after: startingAfter,
      });
      return res;
    } catch (error) {
      logger.error(`[GET] - {admin/stripe/payment-intents} - ${error}`);
      throw new BadRequestException(
        stripeError.FAILED_TO_FETCH_PAYMENT_INTENTS_FROM_STRIPE,
      );
    }
  }
}
