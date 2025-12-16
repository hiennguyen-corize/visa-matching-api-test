import { IsNotEmpty, IsString, IsNumber, IsIn } from 'class-validator';
import { SocialAccountType } from '../types/socialAccount.type';

export class CreateSocialAccountDto {
  @IsNumber()
  @IsNotEmpty()
  userId: number;

  @IsString()
  @IsNotEmpty()
  @IsIn([SocialAccountType.GOOGLE, SocialAccountType.FACEBOOK])
  provider: SocialAccountType;

  @IsString()
  @IsNotEmpty()
  providerId: string;
}
