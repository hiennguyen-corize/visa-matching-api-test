import { Injectable, NotFoundException } from '@nestjs/common';
import { AgencyService } from 'src/agency/agency.service';
import { Agency } from 'src/agency/entities/agency.entity';
import { favoriteAgencyError } from '../favoriteAgency.error';

@Injectable()
export class FavoriteAgencyHelper {
  constructor(private readonly agencyService: AgencyService) {}

  async checkExistingAgency(id: Agency['id']): Promise<void> {
    const agency = await this.agencyService.findOne({
      where: { id },
    });

    if (!agency) {
      throw new NotFoundException(favoriteAgencyError.AGENCY_NOT_FOUND);
    }
  }
}
