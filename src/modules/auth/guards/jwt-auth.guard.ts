import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';
import { ACCESS_TOKEN_COOKIE } from '../../../common/auth-cookies';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    return super.canActivate(context);
  }

  handleRequest<TUser>(
    err: Error | null,
    user: TUser | false,
    _info: unknown,
    context: ExecutionContext,
  ): TUser {
    if (err) {
      const isExpired = (err as { name?: string }).name === 'TokenExpiredError';
      throw new UnauthorizedException(isExpired ? 'Token expired' : 'Invalid token');
    }
    if (!user) {
      const request = context.switchToHttp().getRequest<{ headers?: { authorization?: string }; cookies?: { accessToken?: string } }>();
      const authHeader = request?.headers?.authorization;
      const hasBearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ');
      const hasCookie = request?.cookies?.[ACCESS_TOKEN_COOKIE];
      const message = hasBearer || hasCookie
        ? 'Invalid token (expired or invalid).'
        : 'Missing token. Send Authorization: Bearer <accessToken> or use the accessToken HTTP-only cookie.';
      throw new UnauthorizedException(message);
    }
    return user;
  }
}
