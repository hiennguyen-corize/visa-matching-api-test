import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../entities/user.entity';
import { Brackets, Repository } from 'typeorm';
import { GetUserAdminRequestDto } from './dto/getUserAdminRequest.dto';
import { UserRole } from '../types/user.type';
import { Pagination } from 'nestjs-typeorm-paginate';
import { paginateItems } from 'src/utils/paginate.util';
import { Agency } from 'src/agency/entities/agency.entity';
import { userErrorMessages } from '../user.error';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Agency)
    private readonly agencyRepo: Repository<Agency>,
  ) {}

  async findAll(query: GetUserAdminRequestDto): Promise<Pagination<User>> {
    const { keyword, email, limit, page } = query;

    const queryBuilder = this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.agency', 'agency')
      .where('user.role != :role', { role: UserRole.ADMIN })
      .andWhere(
        new Brackets((qb) => {
          if (keyword) {
            qb.andWhere('user.fullName LIKE :keyword', {
              keyword: `%${keyword}%`,
            });
          }

          if (email) {
            qb.andWhere('user.email = :email', { email });
          }
        }),
      )
      .select([
        'user.id',
        'user.email',
        'user.userName',
        'user.fullName',
        'user.phoneNumber',
        'user.role',
        'user.isActive',
        'user.isBusiness',
        'user.agreedTerms',
        'user.avatar',
        'user.createdAt',
      ])
      .addSelect(['agency'])
      .orderBy('user.createdAt', 'DESC');

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async deactivateUser(id: number): Promise<void> {
    const user = await this.userRepo.findOneBy({ id });

    if (!user) {
      throw new HttpException(
        userErrorMessages.USER_NOT_FOUND,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.userRepo.update(id, { isActive: !user.isActive });

    return;
  }
}
