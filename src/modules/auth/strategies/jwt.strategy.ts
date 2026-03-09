import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { AuthService } from '../auth.service';
import { JwtPayload } from '../../../common/interfaces/jwt-payload.interface';
import { User } from '../../users/entities/user.entity';
import { ACCESS_TOKEN_COOKIE } from '../../../common/auth-cookies';

/** Extract JWT from HTTP-only cookie first, then from Authorization Bearer (for API clients). */
function jwtFromCookieOrHeader(req: Request): string | null {
  const cookie = req?.cookies?.[ACCESS_TOKEN_COOKIE];
  if (cookie && typeof cookie === 'string') return cookie;
  return ExtractJwt.fromAuthHeaderAsBearerToken()(req);
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly config: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: jwtFromCookieOrHeader,
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<User & { permissions: string[]; activeRole?: string | null }> {
    if (payload.type === 'refresh') throw new UnauthorizedException('Use access token');
    const user = await this.authService.validateUser(payload);
    if (!user) throw new UnauthorizedException();
    return Object.assign(user, {
      permissions: payload.permissions ?? [],
      activeRole: payload.activeRole ?? user.roles?.[0] ?? null,
    });
  }
}
