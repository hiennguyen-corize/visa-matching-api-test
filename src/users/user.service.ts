import {
  Injectable,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOneOptions, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';

import { userErrorMessages } from './user.error';

import { NullableType } from 'src/utils/nullable.type';
import { CreateUserRequestDto } from './dto/createUserRequest.dto';
import { CreateUserResponseDto } from './dto/createUserResponse.dto';
import { UpdateUserRequestDto } from './dto/updateUserRequest.dto';
import { successMessage } from 'src/utils/common';
import { UserRole } from './types/user.type';
import { Agency } from 'src/agency/entities/agency.entity';
import { createTransaction } from 'src/utils/typeormTransaction';
import { PHONE_NUMBER_REGEX } from 'src/common/regex/regex';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,

    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,

    private readonly dataSource: DataSource,
  ) {}

  async findOne(condition: FindOneOptions<User>): Promise<NullableType<User>> {
    return this.usersRepository.findOne(condition);
  }

  async create(payload: CreateUserRequestDto): Promise<CreateUserResponseDto> {
    let userId: number;

    let savedUser: User;

    const {
      email,
      password,
      userName,
      fullName,
      isBusiness,
      phoneNumber,
      role,
      avatar,
      agreedTerms,
      company,
      businessNumber,
      bankAccountInfo,
      address,
      isActive,
    } = payload;

    const existingEmail = await this.usersRepository.findOne({
      where: { email },
    });

    if (existingEmail && email) {
      if (existingEmail.isActive) {
        throw new ConflictException(userErrorMessages.EMAIL_ALREADY_EXISTS);
      } else {
        userId = existingEmail.id;
      }
    }

    if (phoneNumber) {
      const isValidPhoneNumber = PHONE_NUMBER_REGEX.test(phoneNumber);

      if (!isValidPhoneNumber) {
        throw new BadRequestException(userErrorMessages.INVALID_PHONE_NUMBER);
      }

      const existingPhoneNumber = await this.usersRepository.findOne({
        where: { phoneNumber },
      });

      if (
        existingPhoneNumber &&
        existingEmail &&
        existingEmail?.id !== existingPhoneNumber?.id
      ) {
        throw new ConflictException(
          userErrorMessages.DATA_CONFLICT_EMAIL_OR_PHONE_BELONG_TO_DIFFERENT_USERS,
        );
      }

      if (existingPhoneNumber?.isActive) {
        throw new ConflictException(
          userErrorMessages.PHONE_NUMBER_ALREADY_EXISTS,
        );
      }
      if (existingPhoneNumber) {
        userId = existingPhoneNumber.id;
      }
    }

    if (!agreedTerms) {
      throw new BadRequestException(
        userErrorMessages.USER_MUST_AGREE_TO_TERMS_AND_CONDITIONS,
      );
    }

    /**
     * TODO: Check if the avatar URL is valid
     * once avatar upload functionality is implemented.
     */

    const salt = await bcrypt.genSalt();

    const hashedPassword = password ? await bcrypt.hash(password, salt) : null;

    const finalPayload = {
      email,
      password: hashedPassword,
      userName,
      fullName,
      isBusiness: role === UserRole.USER ? isBusiness : false,
      phoneNumber,
      role,
      avatar,
      agreedTerms,
      isActive,
      id: userId,
    };

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (QueryBuilder) => {
      savedUser = await QueryBuilder.manager
        .getRepository(User)
        .save(finalPayload);

      if (role === UserRole.AGENCY) {
        const agency = QueryBuilder.manager.getRepository(Agency).create({
          user: savedUser,
          company,
          businessNumber,
          bankAccountInfo,
          address,
        });

        await QueryBuilder.manager.getRepository(Agency).save(agency);
      }
    });

    const { password: _, ...userWithoutPassword } = savedUser;

    return userWithoutPassword;
  }

  async update(
    id: number,
    req,
    payload: UpdateUserRequestDto,
  ): Promise<{ message: string }> {
    if (id !== req.user.id) {
      throw new ForbiddenException();
    }
    const { phoneNumber } = payload;
    const existingUser = await this.findById(id);

    if (!existingUser) {
      throw new BadRequestException(userErrorMessages.USER_NOT_FOUND);
    }

    if (phoneNumber) {
      const isValidPhoneNumber = PHONE_NUMBER_REGEX.test(phoneNumber);

      if (!isValidPhoneNumber) {
        throw new BadRequestException(userErrorMessages.INVALID_PHONE_NUMBER);
      }

      const existingUserByPhoneNumber = await this.findOne({
        where: { phoneNumber },
      });

      if (
        existingUserByPhoneNumber?.isActive &&
        phoneNumber !== existingUser.phoneNumber
      ) {
        throw new ConflictException(
          userErrorMessages.PHONE_NUMBER_ALREADY_EXISTS,
        );
      }
    }

    await this.usersRepository.update(id, payload);

    return successMessage;
  }

  async findById(id: User['id']): Promise<NullableType<User>> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['agency'],
    });

    if (!user) {
      throw new NotFoundException(userErrorMessages.USER_NOT_FOUND);
    }

    return user;
  }

  async findByEmail(email: User['email']): Promise<NullableType<User>> {
    return this.usersRepository.findOne({
      where: { email },
    });
  }

  async updateUser(user: User): Promise<{ message: string }> {
    const existingUser = await this.findById(user.id);

    if (!existingUser) {
      throw new BadRequestException(userErrorMessages.USER_NOT_FOUND);
    }

    await this.usersRepository.update(user.id, user);

    return successMessage;
  }

  async getListAdmins(): Promise<NullableType<User[]>> {
    return this.usersRepository.find({
      where: {
        role: UserRole.ADMIN,
        isActive: true,
        deletedAt: null,
      },
    });
  }
}
