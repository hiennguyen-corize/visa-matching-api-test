import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginateItems } from 'src/utils/paginate.util';
import { Rating } from '../entities/rating.entity';
import { Repository } from 'typeorm';
import { Pagination } from 'nestjs-typeorm-paginate';
import { GetAllRatingQueryDto } from './dto/getAllRatingRequest.dto';
import { ratingError } from '../rating.error';

@Injectable()
export class AdminRatingsService {
  constructor(
    @InjectRepository(Rating)
    private ratingRepository: Repository<Rating>,
  ) {}

  async getAll(query: GetAllRatingQueryDto): Promise<Pagination<Rating>> {
    const { limit, page } = query;

    const queryBuilder = this.ratingRepository
      .createQueryBuilder('rating')
      .leftJoinAndSelect('rating.agency', 'agency')
      .leftJoinAndSelect('agency.user', 'userAgency')
      .leftJoinAndSelect('rating.user', 'user')
      .leftJoinAndSelect('rating.consultationRequest', 'consultationRequest')
      .select([
        'rating.id',
        'rating.star',
        'rating.comment',
        'rating.isPublic',
        'rating.createdAt',
        'rating.reply',
      ])
      .addSelect(['agency'])
      .addSelect([
        'userAgency.id',
        'userAgency.email',
        'userAgency.avatar',
        'userAgency.fullName',
        'userAgency.userName',
      ])
      .addSelect([
        'user.id',
        'user.email',
        'user.avatar',
        'user.fullName',
        'user.userName',
      ])
      .addSelect([
        'consultationRequest.id',
        'consultationRequest.fullName',
        'consultationRequest.location',
      ])
      .orderBy('rating.createdAt', 'DESC');

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async approveRating(id: number): Promise<void> {
    const rating = await this.ratingRepository.findOne({ where: { id } });
    if (!rating) {
      throw new NotFoundException(ratingError.RATING_NOT_FOUND);
    }

    rating.isPublic = !rating.isPublic;

    await this.ratingRepository.save(rating);
  }
}
