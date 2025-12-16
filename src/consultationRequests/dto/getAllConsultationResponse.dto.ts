import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';
import { ConsultationRequestStatus } from '../types/consultationRequest.type';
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

class VisaTypeName {
  @ApiProperty()
  name?: string;
}

class VisaTypeTranslations {
  @ApiProperty({ type: VisaTypeName })
  en: VisaTypeName;

  @ApiProperty({ type: VisaTypeName })
  ja: VisaTypeName;
}

class VisaTypeResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  type: VisaTermType;

  @ApiProperty()
  translations: VisaTypeTranslations;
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

export class GetAllConsultationRequestResponseDto {
  @ApiProperty({ type: [ConsultationRequestDto] })
  items: ConsultationRequestDto[];

  @ApiProperty({ type: MetaResponseDto })
  meta: MetaResponseDto;
}
