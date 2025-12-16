import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AgencyService } from 'src/agency/agency.service';
import { Agency } from 'src/agency/entities/agency.entity';
import { ConsultationRequestsService } from 'src/consultationRequests/consultationRequests.service';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { ratingError } from '../rating.error';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class RatingHelper {
  constructor(
    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepository: Repository<ConsultationRequest>,
    private readonly agencyService: AgencyService,
    private readonly consultationRequestService: ConsultationRequestsService,
  ) {}

  async validateConsultationRequest(
    id: ConsultationRequest['id'],
    agencyId: Agency['id'],
  ): Promise<void> {
    const consultationRequest = await this.consultationRequestService.findOne({
      where: { id, agency: { id: agencyId } },
    });

    if (!consultationRequest) {
      throw new NotFoundException(ratingError.CONSULTATION_REQUEST_NOT_FOUND);
    }

    if (consultationRequest.status !== ConsultationRequestStatus.FINISHED) {
      throw new BadRequestException(
        ratingError.CONSULTATION_REQUEST_IS_NOT_FINISHED,
      );
    }
  }

  async updateConsultationRequestStatus(id: number): Promise<void> {
    await this.consultationRequestRepository.update(id, {
      status: ConsultationRequestStatus.REVIEWED,
    });
  }
}
