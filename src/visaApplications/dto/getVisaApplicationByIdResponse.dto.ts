import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { VisaApplicationStatus } from '../types/visaApplication.type';
import { CreatePaymentServiceResponseDto } from 'src/paymentServices/dto/createPaymentServiceResponse.dto';

class UserDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty({ nullable: true })
  userName: string;

  @ApiProperty({ nullable: true })
  fullName?: string;

  @ApiProperty({ nullable: true })
  phoneNumber?: string;

  @ApiProperty({ nullable: true })
  avatar?: string;
}

class RatingDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  star: number;
}

class AgencyDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  company: string;

  @ApiProperty()
  businessNumber: string;

  @ApiProperty()
  address: string;

  @ApiProperty({ nullable: true })
  language: string[];

  @ApiProperty({ type: UserDto })
  @Type(() => UserDto)
  user: UserDto;
}

class ConsultationRequestDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  fullName: string;

  @ApiProperty({ type: RatingDto, nullable: true })
  @Type(() => RatingDto)
  rating?: RatingDto;

  @ApiProperty({ type: AgencyDto, nullable: true })
  @Type(() => AgencyDto)
  agency?: AgencyDto;
}

export class VisaProgressDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty()
  progress: object;

  @ApiProperty({ example: '2025-07-15T10:00:00.000Z' })
  @Type(() => Date)
  createdAt: Date;

  @ApiProperty({ example: '2025-07-15T12:00:00.000Z' })
  @Type(() => Date)
  updatedAt: Date;
}

class VisaTypeName {
  @ApiProperty()
  name?: string;
}

class VisaTypeTranslations {
  @ApiProperty({ type: VisaTypeName })
  @Type(() => VisaTypeName)
  en: VisaTypeName;

  @ApiProperty({ type: VisaTypeName })
  @Type(() => VisaTypeName)
  ja: VisaTypeName;
}

class VisaTypeDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  translations: VisaTypeTranslations;
}

export class ServiceDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  price: number;

  @ApiProperty({ type: VisaTypeDto })
  @Type(() => VisaTypeDto)
  visaType: VisaTypeDto;
}

export class GetVisaApplicationByIdResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  status: VisaApplicationStatus;

  @ApiProperty({ type: Object })
  infoApplication: object;

  @ApiProperty({ type: Object })
  infoApplicationComment?: object;

  @ApiProperty({ type: UserDto })
  @Type(() => UserDto)
  user: UserDto;

  @ApiProperty({ type: ConsultationRequestDto, nullable: true })
  @Type(() => ConsultationRequestDto)
  consultationRequest: ConsultationRequestDto;

  @ApiProperty({ type: VisaProgressDto, isArray: true })
  @Type(() => VisaProgressDto)
  visaProgress: VisaProgressDto[];

  @ApiProperty({ type: [ServiceDto] })
  @Type(() => ServiceDto)
  services: ServiceDto[];

  @ApiProperty({ type: CreatePaymentServiceResponseDto })
  paymentService: CreatePaymentServiceResponseDto;
}
