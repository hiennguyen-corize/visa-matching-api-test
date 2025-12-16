import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createInfoAgencyWithUser } from './createAgency.helper';
import { registerAndLogin } from '../test/auth.helper';
import { mockupRating } from '../mockups/ratings/mockerRating.helper';
import { createConsultationRequest } from './createConsultationRequest.helper';
import { Rating } from 'src/ratings/entities/rating.entity';
import { Agency } from 'src/agency/entities/agency.entity';
import { UserRole } from 'src/users/types/user.type';
import { mockupRegisterAndLoginData } from '../mockups/users/mockupUsers.helper';

export async function createRating(
  app: INestApplication,
  dataSource: DataSource,
  count: number,
): Promise<{
  agency: Agency;
  userAccessTokens: string[];
  ids: number[];
  agencyAccessToken: string;
}> {
  const userAccessTokens: string[] = [];
  const ids: number[] = [];
  const ratingRepo = dataSource.getRepository(Rating);

  const agencyRes = await createInfoAgencyWithUser(app, dataSource);

  const ratingFaker = await mockupRating(count);

  const userData = mockupRegisterAndLoginData(count, UserRole.USER);

  for (let i = 0; i < count; i++) {
    const userRes = await registerAndLogin(app, dataSource, userData[i]);
    const consultationRequest = await createConsultationRequest(
      app,
      dataSource,
      userRes.accessToken,
      agencyRes.agency.id,
    );

    const newRating = ratingRepo.create({
      star: ratingFaker[i].star,
      comment: ratingFaker[i].comment,
      agency: { id: agencyRes.agency.id },
      user: { id: userRes.user.id },
      consultationRequest: { id: consultationRequest.body.id },
    });

    const ratingRes = await ratingRepo.save(newRating);
    await dataSource.query(
      'UPDATE public.rating SET "is_public" = true WHERE id = $1',
      [ratingRes.id],
    );
    userAccessTokens.push(userRes.accessToken);
    ids.push(ratingRes.id);
  }

  return {
    agency: agencyRes.agency,
    userAccessTokens,
    agencyAccessToken: agencyRes.accessToken,
    ids,
  };
}
