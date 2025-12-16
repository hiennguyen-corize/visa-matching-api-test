import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Pagination } from 'nestjs-typeorm-paginate';
import { paginateItems } from 'src/utils/paginate.util';
import { Repository } from 'typeorm';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';

@Injectable()
export class PaymentServiceAdminService {
  constructor(
    @InjectRepository(PaymentService)
    private readonly paymentServiceRepo: Repository<PaymentService>,
  ) {}

  async findAll(
    payload: PaginateRequestDto,
  ): Promise<Pagination<PaymentService>> {
    const { page, limit } = payload;

    const queryBuilder = this.paymentServiceRepo
      .createQueryBuilder('paymentService')
      .leftJoin('paymentService.consultationRequest', 'consultation')
      .leftJoin('consultation.visaApplication', 'visaApplication')
      .leftJoin('paymentService.service', 'service')
      .leftJoin('consultation.user', 'user')
      .leftJoin('consultation.agency', 'agency')
      .leftJoin('agency.user', 'agencyUser')
      .addSelect([
        'paymentService.note',
        'paymentService.stripe_payment_intent_id',
        'paymentService.status',
        'paymentService.paid_at',
        'paymentService.price',
        'paymentService.due_date',
        'paymentService.reject_reason',
        'paymentService.price_breakdown',
        'paymentService.created_at',
        'paymentService.updated_at',
      ])
      .addSelect(['consultation.id', 'consultation.status'])
      .addSelect(['service.id', 'service.price', 'service.name'])
      .addSelect(['user.id', 'user.avatar', 'user.email', 'user.fullName'])
      .addSelect(['agency.id'])
      .addSelect([
        'agencyUser.id',
        'agencyUser.avatar',
        'agencyUser.email',
        'agencyUser.fullName',
      ])
      .addSelect(['visaApplication.id'])
      .orderBy('paymentService.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }
}
