import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Stripe from 'stripe';
import { Repository } from 'typeorm';

import { StripeCustomer } from './entities/stripeCustomer.entity';
import { CreateStripeCustomerDto } from './dto/CreateStripeCustomersRequest.dto';
import { User } from 'src/users/entities/user.entity';

import { logger } from 'src/config/logger.config';
import { Agency } from 'src/agency/entities/agency.entity';
import { GetStripeTransfersRequestDto } from './dto/GetTransfersRequest.dto';
import { stripeError } from './stripe.error';
import { GetStripeIntentsRequestDto } from './dto/GetStripeIntentsRequest.dto';
import { UsersService } from 'src/users/user.service';
import { System } from 'src/system/entities/system.entity';
import { INVOICE_DAYS_UNTIL_DUE } from 'src/config/payment.config';

@Injectable()
export class StripeCustomerService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  constructor(
    @InjectRepository(StripeCustomer)
    private readonly stripeCustomerRepo: Repository<StripeCustomer>,

    @InjectRepository(System)
    private readonly systemRepo: Repository<System>,

    @InjectRepository(Agency)
    private readonly agencyRepo: Repository<Agency>,

    private readonly userService: UsersService,
  ) {}

  async findOrCreateCustomer(
    dto: CreateStripeCustomerDto,
  ): Promise<StripeCustomer> {
    const existing = await this.stripeCustomerRepo.findOne({
      where: { user_id: dto.user_id },
    });

    if (existing) {
      return existing;
    }

    const stripeCustomer = await this.stripe.customers.create({
      email: dto.email,
      name: dto.name,
      metadata: {
        user_id: dto.user_id.toString(),
      },
    });

    const newCustomer = this.stripeCustomerRepo.create({
      user_id: dto.user_id,
      email: dto.email,
      stripe_customer_id: stripeCustomer.id,
    });

    return this.stripeCustomerRepo.save(newCustomer);
  }

  async findAll(): Promise<StripeCustomer[]> {
    return this.stripeCustomerRepo.find({ relations: ['user'] });
  }

  async findOneByUserId(userId: number): Promise<StripeCustomer> {
    return this.stripeCustomerRepo.findOne({
      where: { user_id: userId },
      relations: ['user'],
    });
  }

  async getPaymentIntentsForCustomerWithAgency(
    userId: User['id'],
    query: GetStripeIntentsRequestDto,
  ) {
    const { limit, startingAfter } = query;

    const stripeCustomer = await this.stripeCustomerRepo.findOne({
      where: { user_id: userId },
    });
    if (!stripeCustomer) {
      throw new NotFoundException(stripeError.STRIPE_CUSTOMER_NOT_FOUND);
    }

    try {
      const res = await this.stripe.paymentIntents.list({
        customer: stripeCustomer.stripe_customer_id,
        limit,
        starting_after: startingAfter,
      });

      return res;
    } catch (error) {
      logger.error(`[GET] - {stripe-customer/me/payment-intents} - ${error}`);
      throw new BadRequestException(
        stripeError.FAILED_TO_FETCH_PAYMENT_INTENTS_FROM_STRIPE,
      );
    }
  }

  async getTransfersForLoggedInAgency(
    userId: User['id'],
    query: GetStripeTransfersRequestDto,
  ) {
    const { limit, startingAfter } = query;

    const agency = await this.agencyRepo.findOne({
      where: { user: { id: userId } },
    });

    try {
      const query = `metadata['agency_stripe_account_id']:'${agency.bankAccountInfo}'`;
      const transfers = await this.stripe.paymentIntents.search({
        query,
        limit,
        page: startingAfter,
      });

      return transfers;
    } catch (error) {
      logger.error(`[GET] - {stripe-customer/me/transfers} - ${error}`);
      throw new BadRequestException(
        stripeError.FAILED_TO_FETCH_PAYMENT_INTENTS_FROM_STRIPE,
      );
    }
  }

  async createInvoice(
    customerEmail: string,
    amount: number,
    description: string,
  ) {
    const existingCustomer = await this.stripeCustomerRepo.findOne({
      where: { email: customerEmail },
    });

    let stripeCustomerId = existingCustomer?.stripe_customer_id;

    if (!stripeCustomerId) {
      const user = await this.userService.findOne({
        where: { email: customerEmail },
      });

      const stripeCustomer = await this.stripe.customers.create({
        email: customerEmail,
      });

      const newRecord = this.stripeCustomerRepo.create({
        user_id: user.id,
        email: customerEmail,
        stripe_customer_id: stripeCustomer.id,
      });
      await this.stripeCustomerRepo.save(newRecord);

      stripeCustomerId = stripeCustomer.id;
    }

    await this.stripe.invoiceItems.create({
      customer: stripeCustomerId,
      amount: Math.round(amount * 100),
      currency: process.env.STRIPE_CURRENCY || 'usd',
      description,
    });

    const daysUntilDue = await this.systemRepo.findOne({
      where: { key: INVOICE_DAYS_UNTIL_DUE },
    });

    const invoice = await this.stripe.invoices.create({
      customer: stripeCustomerId,
      collection_method: 'send_invoice',
      days_until_due: Number(daysUntilDue?.value) || 0,
      auto_advance: true,
    });

    return invoice;
  }
}
