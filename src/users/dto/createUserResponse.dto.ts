import { UserRole } from '../types/user.type';

export class CreateUserResponseDto {
  id: number;
  email: string;
  userName: string;
  phoneNumber: string;
  role: UserRole;
  avatar: string;
}
