import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from 'src/users/types/user.type';
import { authErrorMessages } from '../auth.error';
import { UsersService } from 'src/users/user.service';

@Injectable()
export class AgencyGuard implements CanActivate {
  constructor(private userService: UsersService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    const existingUser = await this.userService.findById(user.id);

    if (!existingUser || existingUser.role !== UserRole.AGENCY) {
      throw new ForbiddenException(
        authErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    }

    return true;
  }
}
