import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';
import { VisaApplicationStatus } from '../types/visaApplication.type';

class VisaApplicationServiceDto {
  @ApiProperty()
  name: string;

  @ApiProperty()
  thumbnail: string;

  @ApiProperty()
  requirement: {
    document: string;
  };

  @ApiProperty()
  price: number;
}

class VisaApplicationUserDto {
  @ApiProperty()
  email: string;

  @ApiProperty({ nullable: true })
  fullName: string | null;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty()
  avatar: string;
}

class InfoApplicationDto {
  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  dateOfBirth: string;

  @ApiProperty()
  nationality: string;

  @ApiProperty()
  passportNumber: string;

  @ApiProperty()
  passportExpiry: string;

  @ApiProperty()
  visaType: string;

  @ApiProperty()
  destinationCountry: string;

  @ApiProperty()
  travelDate: string;

  @ApiProperty()
  returnDate: string;

  @ApiProperty()
  address: string;

  @ApiProperty()
  phone: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  purpose: string;

  @ApiProperty({ required: false })
  passportScan: number;

  @ApiProperty({ required: false })
  photoId: number;

  @ApiProperty({ type: [Number] })
  supportingDocIds: number[];
}

class VisaApplicationResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ type: InfoApplicationDto })
  infoApplication: InfoApplicationDto;

  @ApiProperty({ enum: VisaApplicationStatus })
  status: VisaApplicationStatus;

  @ApiProperty({ type: VisaApplicationServiceDto })
  service: VisaApplicationServiceDto;

  @ApiProperty({ type: VisaApplicationUserDto })
  user: VisaApplicationUserDto;
}

export class GetAllVisaApplicationResponseDto {
  @ApiProperty({ type: [VisaApplicationResponseDto] })
  items: VisaApplicationResponseDto;

  @ApiProperty({ type: MetaResponseDto })
  meta: MetaResponseDto;
}
