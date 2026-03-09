import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback, Profile } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';
import { UsersService } from '../../users/users.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private readonly config: ConfigService,
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {
    super({
      clientID: config.get<string>('GOOGLE_CLIENT_ID', ''),
      clientSecret: config.get<string>('GOOGLE_CLIENT_SECRET', ''),
      callbackURL: config.get<string>('GOOGLE_CALLBACK_URL', 'http://localhost:3000/api/auth/google/callback'),
      scope: ['email', 'profile'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<void> {
    const email = profile.emails?.[0]?.value;
    if (!email) return done(new Error('No email from Google'), undefined);
    let user = await this.usersService.findByGoogleId(profile.id);
    if (!user) {
      user = await this.usersService.findByEmail(email);
      if (user) {
        await this.usersService.updateGoogleProfile(
          user.id,
          profile.id,
          profile.photos?.[0]?.value ?? null,
        );
        user = (await this.usersService.findById(user.id))!;
      } else {
        user = await this.usersService.create({
          email,
          firstName: profile.name?.givenName ?? undefined,
          lastName: profile.name?.familyName ?? undefined,
          googleId: profile.id,
          avatarUrl: profile.photos?.[0]?.value ?? undefined,
          roles: ['CANDIDATE'],
          emailVerified: true,
        });
      }
    }
    done(null, user);
  }
}
