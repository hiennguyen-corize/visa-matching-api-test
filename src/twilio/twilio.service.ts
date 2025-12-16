import {
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio, jwt as TwilioJwt } from 'twilio';
import { UsersService } from 'src/users/user.service';
import { AgencyService } from 'src/agency/agency.service';
import { FindOneOptions, FindOptionsWhere, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateConversationRequestDto } from './dto/createConversationRequest.dto';
import { TwilioRoom } from './entities/twilioRoom.entity';
import { CreateConversationResponseDto } from './dto/createConversationResponse.dto';
import { ConsultationRequestsService } from 'src/consultationRequests/consultationRequests.service';
import { User } from 'src/users/entities/user.entity';
import { GetAllConversationRequestDto } from './dto/getAllConversationRequest.dto';
import { paginateItems } from 'src/utils/paginate.util';
import { UserRole } from 'src/users/types/user.type';
import { GetAllConversationsResponseDto } from './dto/getAllConversationResponse.dto';
import { conversations } from 'src/utils/common';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { NullableType } from 'src/utils/nullable.type';
import { twilioErrorMessages } from './twilio.error';
import { instanceToPlain } from 'class-transformer';

@Injectable()
export class TwilioService {
  private accountSid: string;
  private apiKey: string;
  private apiSecret: string;
  private serviceSid: string;

  private client: Twilio;

  constructor(
    private configService: ConfigService,
    @InjectRepository(TwilioRoom)
    private readonly twilioRoomRepository: Repository<TwilioRoom>,

    private readonly usersService: UsersService,
    private readonly agencyService: AgencyService,

    @Inject(forwardRef(() => ConsultationRequestsService))
    private readonly consultationRequestsService: ConsultationRequestsService,
  ) {
    this.accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    this.apiKey = this.configService.get<string>('TWILIO_API_KEY');
    this.apiSecret = this.configService.get<string>('TWILIO_API_SECRET');
    this.serviceSid = this.configService.get<string>('TWILIO_SERVICE_SID');

    this.client = new Twilio(this.apiKey, this.apiSecret, {
      accountSid: this.accountSid,
    });
  }

  async findOne(conditions: FindOneOptions): Promise<NullableType<TwilioRoom>> {
    return this.twilioRoomRepository.findOne(conditions);
  }

  async createTwilioAccessToken(userId: number): Promise<string> {
    const { AccessToken } = TwilioJwt;
    const ChatGrant = AccessToken.ChatGrant;
    const chatGrant = new ChatGrant({
      serviceSid: this.serviceSid,
    });

    const accessToken = new AccessToken(
      this.accountSid,
      this.apiKey,
      this.apiSecret,
      { identity: userId.toString(), ttl: 3600 },
    );

    accessToken.addGrant(chatGrant);

    return accessToken.toJwt();
  }

  async findByUserAndAgency(
    userId: number,
    agencyId: number,
    consultationId: number,
  ): Promise<TwilioRoom | null> {
    return this.twilioRoomRepository.findOne({
      where: {
        user: { id: userId },
        agency: { id: agencyId },
        consultationRequest: { id: consultationId },
      },
    });
  }

  async createConversation(
    req,
    payload: CreateConversationRequestDto,
  ): Promise<CreateConversationResponseDto> {
    const { userId, agencyId, consultationId } = payload;

    const existingConversation = await this.findByUserAndAgency(
      userId,
      agencyId,
      consultationId,
    );

    if (!existingConversation) {
      return await this.handleCreateConversation(req, payload);
    }

    return {
      conversationSid: existingConversation.conversationSid,
    };
  }

  private async handleCreateConversation(
    req,
    payload: CreateConversationRequestDto,
  ): Promise<CreateConversationResponseDto> {
    let roomName: string;

    const { userId, agencyId, consultationId } = payload;

    await this.usersService.findById(userId);
    const agency = await this.agencyService.getAgencyById(agencyId);
    await this.consultationRequestsService.findById(req, consultationId);

    const nodeEnv = process.env.NODE_ENV;

    if (nodeEnv === 'test') {
      /**
       * In the test environment, the database is cleared after each test run,
       * so user ID = 1 and agency ID = 1 may appear multiple times.
       * This causes conflicts when creating a room name,
       * because the room name must be unique.
       */
      roomName = `client_${userId}_agency_${agencyId}_${new Date()}`;
    } else {
      roomName = `client_${userId}_agency_${agencyId}_consultation_${consultationId}`;
    }

    // TODO: Update conversation content

    const existingConversation = await this.twilioRoomRepository.findOne({
      where: { roomName },
    });

    if (existingConversation) {
      return { conversationSid: existingConversation.conversationSid };
    }

    const conversation =
      await this.client.conversations.v1.conversations.create({
        friendlyName: `${conversations.title}`,
        uniqueName: roomName,
      });

    const participants = await this.client.conversations.v1
      .conversations(conversation.sid)
      .participants.list();

    const identities = participants.map((p) => p.identity);

    if (!identities.includes(userId.toString())) {
      await this.client.conversations.v1
        .conversations(conversation.sid)
        .participants.create({ identity: userId.toString() });
    }

    if (!identities.includes(agency.user.id.toString())) {
      await this.client.conversations.v1
        .conversations(conversation.sid)
        .participants.create({ identity: agency.user.id.toString() });
    }

    const room = this.twilioRoomRepository.create({
      conversationSid: conversation.sid,
      user: { id: userId },
      agency: { id: agencyId },
      consultationRequest: { id: consultationId },
      title: conversation.friendlyName,
      roomName: conversation.uniqueName,
    });

    await this.twilioRoomRepository.save(room);

    return { conversationSid: conversation.sid };
  }

  async findAll(
    req,
    userId: User['id'],
    payload: GetAllConversationRequestDto,
  ): Promise<GetAllConversationsResponseDto> {
    if (req.user.id !== userId) {
      throw new ForbiddenException();
    }

    const { page, limit } = payload;

    const user = await this.usersService.findById(userId);

    const isAgency = req.user.role === UserRole.AGENCY;

    const queryBuilder = this.twilioRoomRepository
      .createQueryBuilder('twilioRoom')
      .leftJoin('twilioRoom.user', 'user')
      .leftJoin('twilioRoom.agency', 'agency')
      .leftJoin('agency.user', 'agencyUser')
      .leftJoin('twilioRoom.consultationRequest', 'consultationRequest')
      .leftJoin('consultationRequest.visaType', 'visaType')
      .leftJoin('consultationRequest.visaApplication', 'visaApplication')
      .select([
        'twilioRoom.id',
        'twilioRoom.conversationSid',
        'twilioRoom.title',
        'twilioRoom.roomName',
        'twilioRoom.status',
        'twilioRoom.createdAt',
        'twilioRoom.updatedAt',
      ])
      .addSelect([
        'user.id',
        'user.email',
        'user.phoneNumber',
        'user.avatar',
        'user.fullName',
        'user.userName',
      ])
      .addSelect([
        'agency.id',
        'agency.company',
        'agency.businessNumber',
        'agency.address',
        'agency.bankAccountInfo',
        'agency.language',
      ])
      .addSelect([
        'consultationRequest.id',
        'consultationRequest.fullName',
        'consultationRequest.location',
        'consultationRequest.status',
        'consultationRequest.hasPassport',
        'consultationRequest.travelDate',
        'consultationRequest.note',
        'consultationRequest.createdAt',
        'consultationRequest.updatedAt',
      ])
      .addSelect([
        'agencyUser.id',
        'agencyUser.email',
        'agencyUser.phoneNumber',
        'agencyUser.avatar',
        'agencyUser.fullName',
        'agencyUser.userName',
      ])
      .addSelect(['visaType.id', 'visaType.name', 'visaType.type'])
      .addSelect(['visaApplication.id'])
      .where(
        isAgency
          ? 'twilioRoom.agency_id = :agencyId'
          : 'twilioRoom.user_id = :userId',
        isAgency ? { agencyId: user.agency.id } : { userId: userId },
      )
      .orderBy('twilioRoom.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const totalItems = await queryBuilder.getCount();

    return paginateItems(queryBuilder, { limit, page }, totalItems);
  }

  async getTwilioRoomByConsultationId(
    req,
    consultationId: ConsultationRequest['id'],
  ): Promise<TwilioRoom> {
    const isAgency = req.user.role === UserRole.AGENCY;

    const consultation = await this.consultationRequestsService.findById(
      req,
      consultationId,
    );

    const whereCondition: FindOptionsWhere<TwilioRoom> = {
      consultationRequest: { id: consultationId },
      ...(isAgency
        ? { agency: { id: consultation.agency.id } }
        : { user: { id: consultation.user.id } }),
    };

    const twilioRoom = await this.twilioRoomRepository.findOne({
      where: whereCondition,
      relations: [
        'agency',
        'consultationRequest',
        'user',
        'consultationRequest.visaApplication',
        'consultationRequest.visaType',
      ],
    });

    if (!twilioRoom) {
      throw new NotFoundException(twilioErrorMessages.TWILIO_ROOM_NOT_FOUND);
    }

    return instanceToPlain(twilioRoom) as TwilioRoom;
  }
}
