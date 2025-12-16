import { BadRequestException, Injectable } from '@nestjs/common';
import { Twilio } from 'twilio';
import { Agency } from 'src/agency/entities/agency.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { FavoriteAgency } from 'src/favoriteAgencies/entities/favoriteAgency.entity';
import { Notification } from 'src/notifications/entities/notification.entity';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { Rating } from 'src/ratings/entities/rating.entity';
import { StripeCustomer } from 'src/stripeCustomer/entities/stripeCustomer.entity';
import { RefreshToken } from 'src/tokens/entities/refreshToken.entity';
import { TwilioRoom } from 'src/twilio/entities/twilioRoom.entity';
import { Verified } from 'src/verified/entities/verified.entity';
import { VisaApplicationProgress } from 'src/visaApplicationProgress/entities/visaApplicationProgress.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { DataSource, In } from 'typeorm';
import { createTransaction } from 'src/utils/typeormTransaction';
import { VisaAttachmentFile } from 'src/visaAttachmentFile/entities/visaAttachmentFile.entity';
import { User } from 'src/users/entities/user.entity';
import { userErrorMessages } from 'src/users/user.error';

@Injectable()
export class TestingService {
  private client: Twilio;

  constructor(private readonly dataSource: DataSource) {}

  async clearUserData(id: User['id']): Promise<void> {
    const user = await this.dataSource.getRepository(User).findOne({
      where: { id },
    });

    if (!user) {
      throw new BadRequestException(userErrorMessages.USER_NOT_FOUND);
    }

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager
        .getRepository(FavoriteAgency)
        .delete({ user: { id } });

      await queryBuilder.manager
        .getRepository(FavoriteAgency)
        .delete({ user: { id: id } });

      await queryBuilder.manager.getRepository(Rating).delete({ user: { id } });

      const consultationRequestIdsObject = await queryBuilder.manager
        .getRepository(ConsultationRequest)
        .find({
          where: { user: { id } },
          select: ['id'],
        });

      const consultationRequestIds = consultationRequestIdsObject.map(
        (request) => request.id,
      );

      if (consultationRequestIds.length > 0) {
        await queryBuilder.manager
          .getRepository(PaymentService)
          .delete({ consultationRequest: In(consultationRequestIds) });
      }

      await queryBuilder.manager
        .getRepository(Verified)
        .delete({ user: { id } });

      await queryBuilder.manager
        .getRepository(Notification)
        .delete({ author: { id } });

      await queryBuilder.manager
        .getRepository(Notification)
        .delete({ receiver: { id } });

      const visaApplicationIds = await queryBuilder.manager
        .getRepository(VisaApplication)
        .find({
          where: { user: { id } },
          select: ['id'],
        });

      const visaApplicationIdsArray = visaApplicationIds.map((visa) => visa.id);

      if (visaApplicationIdsArray.length > 0) {
        await queryBuilder.manager
          .getRepository(VisaApplicationProgress)
          .delete({ visaApplication: In(visaApplicationIdsArray) });

        await queryBuilder.manager
          .getRepository(VisaAttachmentFile)
          .delete({ visaApplication: In(visaApplicationIdsArray) });
      }

      await queryBuilder.manager
        .getRepository(VisaApplication)
        .delete({ user: { id } });

      await queryBuilder.manager
        .getRepository(ConsultationRequest)
        .delete({ user: { id } });

      await queryBuilder.manager
        .getRepository(TwilioRoom)
        .delete({ user: { id } });

      await queryBuilder.manager
        .getRepository(StripeCustomer)
        .delete({ user: { id } });

      await queryBuilder.manager
        .getRepository(RefreshToken)
        .delete({ user: { id } });

      const conversationIds = await queryBuilder.manager
        .getRepository(TwilioRoom)
        .find({
          where: { user: { id } },
        });

      if (conversationIds.length > 0) {
        await queryBuilder.manager
          .getRepository(TwilioRoom)
          .delete(conversationIds);

        for (const conversation of conversationIds) {
          try {
            await this.client.conversations.v1
              .conversations(conversation.conversationSid)
              .remove();
          } catch (error) {
            throw new BadRequestException(error.message);
          }
        }
      }

      const agency = await this.dataSource.getRepository(Agency).findOne({
        where: { user: { id } },
      });

      if (agency) {
        await queryBuilder.manager
          .getRepository(Service)
          .delete({ agency: { id: agency.id } });
      }
    });
  }
}
