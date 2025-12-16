import { BadRequestException, Injectable } from '@nestjs/common';
import { GeoLocationService } from 'src/geoLocations/geoLocation.service';
import { SelectQueryBuilder, Brackets, Repository } from 'typeorm';
import * as dayjs from 'dayjs';
import { Service } from '../entities/visaService.entity';
import { visaServiceError } from '../visaService.error';
import { Region } from 'src/geoLocations/entities/region.entity';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { Agency } from 'src/agency/entities/agency.entity';

@Injectable()
export class VisaServiceSearchHelper {
  constructor(private readonly geoLocationService: GeoLocationService) {}

  async getServiceIds(
    visaServiceRepo: Repository<Service>,
    agencyRepo: Repository<Agency>,
    regionRepo: Repository<Region>,
    prefectureRepo: Repository<Prefecture>,
    keySearch?: string,
  ): Promise<number[]> {
    if (!keySearch) {
      return [];
    }

    const visaServiceIds: number[] = [];
    const serviceNameIds: number[] = [];
    const prefectureIds: number[] = [];
    const agencyNameIds: number[] = [];

    keySearch = keySearch.trim();

    const services = await visaServiceRepo
      .createQueryBuilder('service')
      .where(
        `(to_tsvector('simple', service.name) @@ plainto_tsquery('simple', :keySearch)) 
      OR (service.name ILIKE :likeKey)`,
        {
          keySearch,
          likeKey: `%${keySearch}%`,
        },
      )
      .getMany();

    if (services.length > 0) {
      const result = services.map((s) => s.id);
      serviceNameIds.push(...result);
    }

    const agencies = await agencyRepo
      .createQueryBuilder('agency')
      .leftJoin('agency.user', 'user')
      .where(
        `(to_tsvector('simple', CONCAT(user.fullName, ' ', agency.company)) @@ plainto_tsquery('simple', :keySearch))
      OR (CONCAT(user.fullName, ' ', agency.company) ILIKE :likeKey)`,
        {
          keySearch,
          likeKey: `%${keySearch}%`,
        },
      )
      .andWhere('user.isActive = :isActive', { isActive: true })
      .getMany();

    if (agencies.length > 0) {
      const agencyIds = agencies.map((a) => a.id);
      const services = await visaServiceRepo
        .createQueryBuilder('service')
        .where('service.agency_id IN (:...agencyIds)', {
          agencyIds,
        })
        .getMany();

      if (services.length > 0) {
        const serviceAgencyIds = services.map((s) => s.id);
        if (serviceAgencyIds.length > 0) {
          agencyNameIds.push(...serviceAgencyIds);
        }
      }
    }

    const result = new Set([...serviceNameIds, ...agencyNameIds]);
    if (result.size > 0) {
      visaServiceIds.push(...Array.from(result));
    }

    const [region, prefecture] = await Promise.all([
      regionRepo
        .createQueryBuilder('region')
        .where(
          `(to_tsvector('simple', region.name) @@ plainto_tsquery('simple', :keySearch))
          OR (region.name ILIKE :likeKey)`,
          { keySearch, likeKey: `%${keySearch}%` },
        )
        .getOne(),
      prefectureRepo
        .createQueryBuilder('prefecture')
        .where(
          `(to_tsvector('simple', prefecture.name) @@ plainto_tsquery('simple', :keySearch))
          OR (prefecture.name ILIKE :likeKey)`,
          { keySearch, likeKey: `%${keySearch}%` },
        )
        .getOne(),
    ]);

    if (!region && !prefecture) {
      return visaServiceIds;
    }

    if (region) {
      const prefectures = await this.geoLocationService.findManyPrefecture({
        where: { regionId: region.id },
      });
      const result = prefectures.map((p) => p.id);
      prefectureIds.push(...result);
    } else if (prefecture) {
      prefectureIds.push(prefecture.id);
    }

    if (prefectureIds.length > 0) {
      const services = await visaServiceRepo
        .createQueryBuilder('service')
        .where('service.prefectureId IN (:...prefectureIds)', {
          prefectureIds,
        })
        .getMany();

      if (services.length > 0) {
        const servicePrefectureIds = services.map((s) => s.id);

        const result = new Set([...visaServiceIds, ...servicePrefectureIds]);
        if (result.size > 0) {
          return Array.from(result);
        }
      }
    }

    return visaServiceIds;
  }

  async handleSearchByProcessing(
    arrivalDate: Date,
    queryBuilder: SelectQueryBuilder<Service>,
  ) {
    if (!arrivalDate) {
      return queryBuilder;
    }

    const numberOfProcessingDays = dayjs(arrivalDate).diff(dayjs(), 'day') + 1;

    if (numberOfProcessingDays <= 0) {
      throw new BadRequestException(visaServiceError.DATE_NOT_IN_FUTURE);
    }

    const cleanedProcessing = `regexp_replace(service.processing, '\\s+', '', 'g')`;
    const hasDash = `POSITION('-' IN ${cleanedProcessing}) > 0`;

    const max = `CASE 
                  WHEN ${hasDash} 
                    THEN CAST(split_part(${cleanedProcessing}, '-', 2) AS INTEGER)
                    ELSE CAST(${cleanedProcessing} AS INTEGER) 
                  END`;

    queryBuilder.andWhere(
      new Brackets((qb) => {
        qb.andWhere(`${max} <= :numberOfProcessingDays`, {
          numberOfProcessingDays,
        });
      }),
    );

    return queryBuilder;
  }

  async searchVisaServiceByPrice(
    queryBuilder: SelectQueryBuilder<Service>,
    minPrice?: number,
    maxPrice?: number,
  ): Promise<SelectQueryBuilder<Service>> {
    if (minPrice && maxPrice) {
      if (maxPrice < minPrice) {
        throw new BadRequestException(
          visaServiceError.MAX_PRICE_MUST_BE_GREATER_THAN_MIN_PRICE,
        );
      }
      queryBuilder.andWhere('service.price BETWEEN :min AND :max', {
        min: minPrice,
        max: maxPrice,
      });
    } else if (minPrice) {
      queryBuilder.andWhere('service.price >= :min', { min: minPrice });
    } else if (maxPrice) {
      queryBuilder.andWhere('service.price <= :max', { max: maxPrice });
    }

    return queryBuilder;
  }
}
