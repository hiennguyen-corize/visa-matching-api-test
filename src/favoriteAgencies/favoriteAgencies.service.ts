import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { FavoriteAgency } from './entities/favoriteAgency.entity';
import { Agency } from 'src/agency/entities/agency.entity';
import { favoriteAgencyError } from './favoriteAgency.error';
import { FavoriteAgencyHelper } from './helper/favoriteAgencies.helper';
import { AgencyService } from 'src/agency/agency.service';
import { GetFavoriteAgenciesResponseDto } from './dto/getFavoriteAgenciesResponse.dto';
import { GetFavoriteAgenciesRequestDto } from './dto/getFavoriteAgenciesRequest.dto';
import { PAGINATE_EMPTY_META } from './favoriteAgencies.constant';

@Injectable()
export class FavoriteAgenciesService {
  constructor(
    @InjectRepository(FavoriteAgency)
    private readonly favoriteAgencyRepo: Repository<FavoriteAgency>,

    private readonly agencyService: AgencyService,

    private readonly favoriteAgencyHelper: FavoriteAgencyHelper,
  ) {}

  async getUserFavorites(
    userId: number,
    query: GetFavoriteAgenciesRequestDto,
  ): Promise<GetFavoriteAgenciesResponseDto> {
    const { limit, page } = query;

    // Validate pagination parameters
    const validatedLimit = Math.max(1, Math.min(limit, 100)); // Ensure limit is between 1 and 100
    const validatedPage = Math.max(1, page); // Ensure page is at least 1

    const userFavorites = await this.favoriteAgencyRepo.findOne({
      where: { user: { id: userId } },
    });

    if (!userFavorites || userFavorites.favoriteAgencyIds.length === 0) {
      return {
        items: [],
        meta: {
          currentPage: validatedPage,
          ...PAGINATE_EMPTY_META,
          itemsPerPage: validatedLimit,
        },
      };
    }

    const totalItems = userFavorites.favoriteAgencyIds.length;
    const totalPages = Math.ceil(totalItems / validatedLimit);
    const offset = (validatedPage - 1) * validatedLimit;
    
    // Ensure offset doesn't exceed array length
    const safeOffset = Math.min(offset, totalItems);
    const idsToFetch = userFavorites.favoriteAgencyIds.slice(
      safeOffset,
      safeOffset + validatedLimit,
    );

    const agencies = await this.agencyService.findByIds(idsToFetch);

    return {
      items: agencies,
      meta: {
        currentPage: validatedPage,
        itemCount: agencies.length,
        itemsPerPage: validatedLimit,
        totalItems,
        totalPages,
      },
    };
  }

  async addFavorite(
    id: User['id'],
    agencyId: Agency['id'],
  ): Promise<{ message: string }> {
    await this.favoriteAgencyHelper.checkExistingAgency(agencyId);

    let userFavorites = await this.favoriteAgencyRepo.findOne({
      where: { user: { id } },
    });

    if (!userFavorites) {
      userFavorites = this.favoriteAgencyRepo.create({
        user: { id },
        favoriteAgencyIds: [agencyId],
      });

      await this.favoriteAgencyRepo.save(userFavorites);

      return;
    }

    const alreadyFavorited = userFavorites.favoriteAgencyIds.includes(agencyId);

    if (alreadyFavorited) {
      throw new BadRequestException(
        favoriteAgencyError.FAVORITE_ALREADY_EXISTS,
      );
    }

    userFavorites.favoriteAgencyIds.push(agencyId);
    await this.favoriteAgencyRepo.save(userFavorites);

    return { message: 'AGENCY_ADDED_TO_FAVORITES' };
  }

  async removeFavorite(id: User['id'], agencyId: Agency['id']): Promise<void> {
    const userFavorites = await this.favoriteAgencyRepo.findOne({
      where: { user: { id } },
    });

    if (!userFavorites || !userFavorites.favoriteAgencyIds.includes(agencyId)) {
      throw new NotFoundException(favoriteAgencyError.FAVORITE_NOT_FOUND);
    }

    userFavorites.favoriteAgencyIds = userFavorites.favoriteAgencyIds.filter(
      (id) => id !== agencyId,
    );

    await this.favoriteAgencyRepo.save(userFavorites);
  }
}
