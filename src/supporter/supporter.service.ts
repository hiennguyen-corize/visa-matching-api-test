import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { instanceToPlain } from 'class-transformer';
import { Agency } from 'src/agency/entities/agency.entity';
import {
  formatMailContent,
  mailContent,
  subjectMail,
} from 'src/config/mail.config';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';
import { MailService } from 'src/mails/mail.service';
import { ConsultationSupporter } from 'src/supporter/entities/consultationSupporter.entity';
import { Supporter } from 'src/supporter/entities/supporter.entity';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';
import { User } from 'src/users/entities/user.entity';
import { UserRole } from 'src/users/types/user.type';
import {
  generatePassword,
  getCurrentMonthYear,
  getSystemMail,
  successMessage,
} from 'src/utils/common';
import { createTransaction } from 'src/utils/typeormTransaction';
import { DataSource, DeepPartial, In, Repository } from 'typeorm';
import { ActiveDateDto } from './dto/activeDate.dto';
import { CreateSupporterRequestDto } from './dto/createSupporterRequest.dto';
import { UpdateSupporterRequestDto } from './dto/updateSupporterRequest.dto';
import { SupporterHelper } from './helper/supporter.helper';
import { supporterErrorMessages } from './supporter.error';

@Injectable()
export class SupporterService {
  constructor(
    @InjectRepository(Supporter)
    private readonly supporterRepository: Repository<Supporter>,
    @InjectRepository(ConsultationSupporter)
    private readonly consultationSupporterRepository: Repository<ConsultationSupporter>,
    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepository: Repository<ConsultationRequest>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,

    private readonly dataSource: DataSource,
    private readonly mailService: MailService,
    private readonly systemAdminService: SystemAdminService,
    private readonly supporterHelper: SupporterHelper,
  ) {}

  async createSupporter(userId: number, payload: CreateSupporterRequestDto) {
    const { consultationRequestIds, email, phoneNumber, ...supporterData } =
      payload;
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['agency'],
    });

    await this.supporterHelper.validateSupporter(email, phoneNumber);

    // Generate password
    const password = generatePassword();

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    const userPayload: DeepPartial<User> = {
      password: hashedPassword,
      role: UserRole.SUPPORTER,
      email,
      phoneNumber,
      agreedTerms: true,
      isActive: true,
      ...supporterData,
    };

    const currentMonth = getCurrentMonthYear();
    const now = new Date();

    const activeDate: ActiveDateDto = {
      items: [
        {
          month: currentMonth,
          dateRanges: [
            {
              startDate: now,
            },
          ],
        },
      ],
    };

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      const userSupporter = queryBuilder.manager
        .getRepository(User)
        .create(userPayload);

      await queryBuilder.manager.getRepository(User).save(userSupporter);

      const supporterPayload: DeepPartial<Supporter> = {
        ...supporterData,
        user: userSupporter,
        agency: user.agency,
        activeDate,
      };

      const supporter = queryBuilder.manager
        .getRepository(Supporter)
        .create(supporterPayload);

      await queryBuilder.manager.getRepository(Supporter).save(supporter);

      if (consultationRequestIds) {
        const newConsultationRequestIds = [...new Set(consultationRequestIds)];
        const consultationRequests =
          await this.consultationRequestRepository.find({
            where: {
              id: In(newConsultationRequestIds),
              agency: { id: user.agency.id },
            },
          });

        if (consultationRequests.length !== newConsultationRequestIds.length) {
          throw new BadRequestException(
            supporterErrorMessages.INVALID_CONSULTATION_REQUEST_IDS,
          );
        }

        await queryBuilder.manager.getRepository(ConsultationSupporter).insert(
          consultationRequests.map((consultationRequest) => ({
            consultationRequest,
            supporter,
          })),
        );
      }

      // Send welcome email to supporter
      const system = await this.systemAdminService.getSystem();
      const { subjectMailSystem, mailContentSystem } = getSystemMail({
        system,
      });

      const subject =
        subjectMailSystem?.createSupporter || subjectMail.createSupporter;
      const templateContent =
        mailContentSystem?.createSupporter || mailContent.createSupporter;
      const viewLink = `${process.env.CLIENT_URL}/login`;

      const mailData: SendDynamicMailRequestDto = {
        to: email,
        content: formatMailContent(templateContent, {
          fullName: supporterData.fullName,
          agencyName: user.fullName,
          email,
          password,
        }),
        viewLink,
        subject,
      };

      await this.mailService.sendDynamicMail(mailData);
    });

    return successMessage;
  }

  async getSupporterById(id: number) {
    const supporter = await this.supporterRepository.findOne({
      where: {
        id,
        user: { role: UserRole.SUPPORTER },
      },
      relations: [
        'user',
        'consultationSupporters',
        'consultationSupporters.consultationRequest',
      ],
    });

    if (!supporter) {
      throw new NotFoundException(supporterErrorMessages.SUPPORTER_NOT_FOUND);
    }

    return instanceToPlain(supporter);
  }

  async updateSupporter(
    userId: number,
    supporterId: number,
    payload: UpdateSupporterRequestDto,
  ) {
    const { consultationRequestIds } = payload;
    const newConsultationRequestIds = [...new Set(consultationRequestIds)];

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['agency'],
    });

    const supporter = await this.supporterRepository.findOne({
      where: { id: supporterId, agency: { id: user.agency.id } },
      relations: ['user', 'agency'],
    });

    if (!supporter) {
      throw new NotFoundException(supporterErrorMessages.SUPPORTER_NOT_FOUND);
    }

    const consultationRequests = await this.consultationRequestRepository.find({
      where: {
        id: In(newConsultationRequestIds),
        agency: { id: user.agency.id },
      },
    });

    if (consultationRequests.length !== newConsultationRequestIds.length) {
      throw new BadRequestException(
        supporterErrorMessages.INVALID_CONSULTATION_REQUEST_IDS,
      );
    }

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager.getRepository(ConsultationSupporter).delete({
        supporter,
      });

      if (newConsultationRequestIds.length > 0) {
        await queryBuilder.manager.getRepository(ConsultationSupporter).insert(
          consultationRequests.map((consultationRequest) => ({
            consultationRequest,
            supporter,
          })),
        );
      }
    });

    return successMessage;
  }
}
