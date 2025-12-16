import { Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req) {
    return req?.user ? req.user.id : '';
  }

  async handleRequest(requestProps: ThrottlerRequest): Promise<boolean> {
    if (process.env.NODE_ENV === 'test') {
      return true;
    }

    const req = requestProps.context.switchToHttp().getRequest();
    const user = req.user;

    if (user) {
      return super.handleRequest(requestProps);
    }

    return true;
  }
}
