import { ApiProperty } from '@nestjs/swagger';
import { Agency } from 'src/agency/entities/agency.entity';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { User } from 'src/users/entities/user.entity';
import { VisaTermType } from 'src/visaTypes/types/visaType.type';

class UserResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty()
  avatar: string;
}

class AgencyResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  company: string;

  @ApiProperty()
  businessNumber: string;

  @ApiProperty()
  address: string;

  @ApiProperty()
  bankAccountInfo: string;

  @ApiProperty()
  user: UserResponseDto;
}

class VisaTypeResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  type: VisaTermType;
}

export class ConsultationRequestDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  location: string;

  @ApiProperty()
  hasPassport: boolean;

  @ApiProperty()
  travelDate: Date;

  @ApiProperty({ required: false })
  note?: string;

  @ApiProperty()
  status: ConsultationRequestStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  user: UserResponseDto;

  @ApiProperty()
  visaType: VisaTypeResponseDto;

  @ApiProperty()
  agency: AgencyResponseDto;
}

export class GetAllConversationsDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  conversationSid: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  roomName: string;

  @ApiProperty()
  status: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  user: User;

  @ApiProperty()
  consultationRequest: ConsultationRequest;

  @ApiProperty()
  agency: Agency;
}

export class GetAllConversationsResponseDto {
  @ApiProperty({ type: [GetAllConversationsDto] })
  items: GetAllConversationsDto[];

  @ApiProperty({ type: MetaResponseDto })
  meta: MetaResponseDto;
}
