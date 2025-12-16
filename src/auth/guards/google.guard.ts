import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  getAuthenticateOptions(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const state = request.query.state;
    return {
      state,
      prompt: 'select_account',
    };
  }

  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }
}
