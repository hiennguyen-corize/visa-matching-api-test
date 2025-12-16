import * as request from 'supertest';
import * as bcrypt from 'bcrypt';

import { INestApplication, HttpStatus } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { GetMeResponseDto } from 'src/auth/dto/getMeResponse.dto';
import { CreateUserRequestDto } from 'src/users/dto/createUserRequest.dto';

import { UserRole } from 'src/users/types/user.type';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';

const DEFAULT_USER_DATA: CreateUserRequestDto = mockupRegisterAndLoginData(
  1,
  UserRole.USER,
)[0];

export async function registerUser(
  app: INestApplication,
  dataSource: DataSource,
  userData: CreateUserRequestDto = DEFAULT_USER_DATA,
): Promise<GetMeResponseDto> {
  const userRes = await request(app.getHttpServer())
    .post('/auth/register')
    .send(userData)
    .expect(HttpStatus.CREATED);

  await dataSource.query(
    `UPDATE "user" SET "is_active" = true WHERE "email" = $1`,
    [userData.email],
  );

  return userRes.body;
}

export async function loginUser(
  app: INestApplication,
  email: string,
  password: string,
): Promise<{ accessToken: string }> {
  const loginRes = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password })
    .expect(HttpStatus.OK);

  return { accessToken: loginRes.body.accessToken };
}

export async function loginAdmin(
  app: INestApplication,
  email: string,
  password: string,
): Promise<{ accessToken: string }> {
  const loginRes = await request(app.getHttpServer())
    .post('/admin/auth/login')
    .send({ email, password })
    .expect(HttpStatus.OK);

  return { accessToken: loginRes.body.accessToken };
}

export async function registerAndLogin(
  app: INestApplication,
  dataSource: DataSource,
  userData: CreateUserRequestDto = DEFAULT_USER_DATA,
): Promise<{ user: GetMeResponseDto; accessToken: string }> {
  const user = await registerUser(app, dataSource, userData);

  const { accessToken } = await loginUser(
    app,
    userData.email,
    userData.password,
  );
  return { user, accessToken };
}

export async function createAdminAndLogin(
  app: INestApplication,
  dataSource: DataSource,
  {
    email = 'admin@example.com',
    password = 'Password123!',
    fullName = 'Admin User',
    userName = 'Admin',
    role = 'ADMIN',
    phoneNumber = '090000000',
  }: {
    email?: string;
    password?: string;
    fullName?: string;
    userName?: string;
    role?: string;
    phoneNumber?: string;
  } = {},
): Promise<{ accessToken: string }> {
  const hashedPassword = await bcrypt.hash(password, 10);

  await dataSource.query(
    `
    INSERT INTO "user" (
      email, password, "full_name", "user_name", role, "phone_number", "is_active"
    ) VALUES (
      $1, $2, $3, $4, $5, $6, true
    )
    `,
    [email, hashedPassword, fullName, userName, role, phoneNumber],
  );

  return loginAdmin(app, email, password);
}
