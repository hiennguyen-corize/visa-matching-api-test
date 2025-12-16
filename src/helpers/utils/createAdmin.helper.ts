import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { mockupRegisterAndLoginData } from '../mockups/users/mockupUsers.helper';
import { UserRole } from 'src/users/types/user.type';
import { INestApplication } from '@nestjs/common';
import { User } from 'src/users/entities/user.entity';
import { loginAdmin } from '../test/auth.helper';

export async function createAdmin(
  app: INestApplication,
  dataSource: DataSource,
): Promise<{ accessToken: string }> {
  const userRepo = dataSource.getRepository(User);

  const userData = mockupRegisterAndLoginData(1, UserRole.ADMIN)[0];

  const salt = await bcrypt.genSalt();

  const hashedPassword = await bcrypt.hash(userData.password, salt);

  const newUser = userRepo.create({
    ...userData,
    password: hashedPassword,
  });

  const user = await userRepo.save(newUser);

  await dataSource.query(
    `UPDATE public.user SET "is_active" = true WHERE id = $1`,
    [user.id],
  );

  const res = await loginAdmin(app, user.email, userData.password);

  return { accessToken: res.accessToken };
}
