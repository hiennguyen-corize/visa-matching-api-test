import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-facebook';
import { AUTH_TYPE, AuthType } from './google.strategy';

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor() {
    super({
      clientID: process.env.FACEBOOK_CLIENT_ID,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
      callbackURL: process.env.FACEBOOK_CALLBACK_URL,
      profileFields: ['id', 'emails', 'name', 'displayName', 'photos'],
      scope: ['email'],
      passReqToCallback: true,
    });
  }

  async validate(
    req,
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const { id, emails, name, photos } = profile;

    const rawState = req.query.state;

    let parsedState: { agreedTerms?: boolean; type: AuthType } = {
      type: AUTH_TYPE.register,
    };

    parsedState = rawState ? JSON.parse(rawState as string) : parsedState;

    return {
      providerId: id,
      email: emails?.[0]?.value,
      firstName: name?.givenName,
      lastName: name?.familyName,
      avatar: photos?.[0]?.value,
      agreedTerms: parsedState.agreedTerms ?? false,
      authType: parsedState.type || AUTH_TYPE.register,
    };
  }
}
