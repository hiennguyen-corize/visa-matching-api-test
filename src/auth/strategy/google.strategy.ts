import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';

export const AUTH_TYPE = {
  login: 'LOGIN',
  register: 'REGISTER',
} as const;

export type AuthType = (typeof AUTH_TYPE)[keyof typeof AUTH_TYPE];
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor() {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
      scope: ['email', 'profile'],
      passReqToCallback: true,
    });
  }

  authorizationParams() {
    return {
      prompt: 'select_account',
    };
  }

  async validate(req, _accessToken, _refreshToken, profile, done) {
    const { id, name, emails, photos } = profile;

    const rawState = req.query.state;

    let parsedState: { agreedTerms?: boolean; type: AuthType } = {
      type: AUTH_TYPE.register,
    };

    parsedState = rawState ? JSON.parse(rawState) : {};

    const user = {
      providerId: id,
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      avatar: photos[0].value,
      agreedTerms: parsedState.agreedTerms ?? false,
      authType: parsedState.type || AUTH_TYPE.register,
    };

    done(null, user);
  }
}
