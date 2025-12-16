import { SortOrder } from 'src/common/dto/paginateRequest.dto';
import { Supporter } from 'src/supporter/entities/supporter.entity';
import { SelectQueryBuilder } from 'typeorm';

export class SupporterQueryHelper {
  constructor(private readonly qb: SelectQueryBuilder<Supporter>) {}

  applySearch(search?: string): this {
    if (!search) {
      return this;
    }

    const s = `%${search.trim()}%`;

    this.qb.andWhere(
      `(supporter.company ILIKE :s
        OR supporter.address ILIKE :s
        OR user.full_name ILIKE :s
        OR user.email ILIKE :s
        OR user.phone_number ILIKE :s
        OR agency.company ILIKE :s
        OR agency.address ILIKE :s)`,
      { s },
    );

    return this;
  }

  applySort(sortOrder: SortOrder, sortBy?: string): this {
    const allowedSort = [
      'id',
      'company',
      'createdAt',
      'status',
      'totalConsultations',
    ];

    if (allowedSort.includes(sortBy)) {
      const order = sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      if (sortBy === 'totalConsultations') {
        this.qb.orderBy('totalConsultations', order);
      } else {
        this.qb.orderBy(`supporter.${sortBy}`, order);
      }
    } else {
      this.qb.orderBy('supporter.createdAt', 'DESC');
    }

    return this;
  }

  getQueryBuilder(): SelectQueryBuilder<Supporter> {
    return this.qb;
  }
}
