import * as request from 'supertest';
import { INestApplication, HttpStatus } from '@nestjs/common';

import { StripeCustomer } from 'src/stripeCustomer/entities/stripeCustomer.entity';
import { UserRole } from 'src/users/types/user.type';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { DataSource } from 'typeorm';
import { generateFakeVietnamPhoneNumber } from 'src/helpers/mockups/users/mockupUsers.helper';

describe('StripeCustomerController (e2e) - MOCK Stripe', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let stripeCustomerRepo;
  let testStripeCustomer: StripeCustomer;
  let user;

  const testContext = setupTestApp(app, dataSource, ['user']);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeAll(async () => {
    const userRes = await registerAndLogin(app, dataSource, {
      email: `stripe@example.com`,
      userName: 'Stripe E2E',
      fullName: 'Test',
      isBusiness: false,
      phoneNumber: generateFakeVietnamPhoneNumber(),
      password: 'hashed-password',
      role: UserRole.USER,
      agreedTerms: true,
    });

    stripeCustomerRepo = dataSource.getRepository(StripeCustomer);

    user = userRes.user;

    testStripeCustomer = stripeCustomerRepo.create({
      user_id: user.id,
      email: user.email,
      stripe_customer_id: 'cus_test_mock_id',
    });
    await stripeCustomerRepo.save(testStripeCustomer);
  });

  describe('Customer get payment history', () => {
    it('should return 401 if no token is provided', async () => {
      const response = await request(app.getHttpServer()).get(
        '/stripe-customer/me/payment-intents',
      );

      expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('Agency get transfers', () => {
    it('should return 401 if no token is provided', async () => {
      const response = await request(app.getHttpServer()).get(
        '/stripe-customer/me/transfers',
      );

      expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('Admin get payment history', () => {
    it('should return 401 if no token is provided', async () => {
      const response = await request(app.getHttpServer()).get(
        '/admin/stripe/payment-intents',
      );

      expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    });
  });
});
