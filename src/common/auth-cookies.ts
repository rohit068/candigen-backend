import { Response } from 'express';
import { ConfigService } from '@nestjs/config';

export const ACCESS_TOKEN_COOKIE = 'accessToken';
export const REFRESH_TOKEN_COOKIE = 'refreshToken';

const DEFAULT_MAX_AGE_ACCESS = 15 * 60; // 15 min in seconds
const DEFAULT_MAX_AGE_REFRESH = 7 * 24 * 60 * 60; // 7 days
const REMEMBER_ME_MAX_AGE_REFRESH = 30 * 24 * 60 * 60; // 30 days

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  options: {
    expiresInAccess?: number;
    rememberMe?: boolean;
    config?: ConfigService;
  } = {},
): void {
  const config = options.config;
  const isProd = config?.get('NODE_ENV') === 'production';
  const sameSite: 'strict' | 'lax' = isProd ? 'strict' : 'lax';

  const accessMaxAge = options.expiresInAccess ?? config?.get('JWT_ACCESS_EXPIRES_IN') ?? DEFAULT_MAX_AGE_ACCESS;
  const accessSeconds = typeof accessMaxAge === 'string' ? parseExpiryToSeconds(accessMaxAge) : accessMaxAge;
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    path: '/',
    maxAge: accessSeconds * 1000,
  });

  const refreshMaxAge = options.rememberMe ? REMEMBER_ME_MAX_AGE_REFRESH : DEFAULT_MAX_AGE_REFRESH;
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    path: '/',
    maxAge: refreshMaxAge * 1000,
  });
}

function parseExpiryToSeconds(exp: string): number {
  const match = exp.match(/^(\d+)([smhd])$/);
  if (!match) return 900;
  const n = parseInt(match[1], 10);
  const unit = match[2];
  if (unit === 's') return n;
  if (unit === 'm') return n * 60;
  if (unit === 'h') return n * 3600;
  if (unit === 'd') return n * 86400;
  return 900;
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_TOKEN_COOKIE, { path: '/', httpOnly: true });
  res.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/', httpOnly: true });
}
