import { Controller, Post, Body, Get, Query, UseGuards, Req, Res, UnauthorizedException } from '@nestjs/common';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService, TokenPair } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { SwitchRoleDto } from './dto/switch-role.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { setAuthCookies, clearAuthCookies, REFRESH_TOKEN_COOKIE } from '../../common/auth-cookies';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user. Tokens set in HTTP-only cookies; body returns user only.' })
  @ApiResponse({ status: 201, description: 'User registered; access + refresh in cookies' })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.authService.register({
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phoneNumber: dto.phoneNumber,
      roles: dto.roles,
    });
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken, {
      config: this.config,
      expiresInAccess: tokens.expiresIn,
    });
    return {
      user: { id: user.id, email: user.email, name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email, roles: user.roles, phoneNumber: user.phoneNumber },
      expiresIn: tokens.expiresIn,
    };
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login. Tokens set in HTTP-only cookies; body returns user only.' })
  @ApiResponse({ status: 200, description: 'User + expiresIn; access + refresh in cookies' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: unknown; expiresIn: number; activeRole?: string | null }> {
    const { user, tokens } = await this.authService.login(dto.email, dto.password, {
      deviceId: dto.deviceId,
      deviceFingerprint: dto.deviceFingerprint,
      rememberMe: dto.rememberMe,
    });
    const activeRole = user.roles?.[0] ?? null;
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken, {
      config: this.config,
      expiresInAccess: tokens.expiresIn,
      rememberMe: dto.rememberMe,
    });
    return {
      user: {
        id: user.id,
        email: user.email,
        name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email,
        roles: user.roles,
        phoneNumber: user.phoneNumber,
        activeRole,
      },
      expiresIn: tokens.expiresIn,
      activeRole,
    };
  }

  @Post('switch-role')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Switch active role; new tokens in cookies' })
  @ApiResponse({ status: 200, description: 'activeRole + expiresIn; new tokens in cookies' })
  async switchRole(
    @CurrentUser() user: User,
    @Body() dto: SwitchRoleDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.switchRole(user.id, dto.role);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken, {
      config: this.config,
      expiresInAccess: tokens.expiresIn,
    });
    return { expiresIn: tokens.expiresIn, activeRole: dto.role };
  }

  @Public()
  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token. Uses refreshToken cookie or body.' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ expiresIn: number }> {
    const refreshToken = dto.refreshToken ?? req.cookies?.[REFRESH_TOKEN_COOKIE];
    if (!refreshToken) throw new UnauthorizedException('Refresh token required (cookie or body)');
    const tokens = await this.authService.refresh(refreshToken);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken, {
      config: this.config,
      expiresInAccess: tokens.expiresIn,
    });
    return { expiresIn: tokens.expiresIn };
  }

  @Post('resend-verification')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Resend verification email (for logged-in unverified users)' })
  @ApiResponse({ status: 200, description: 'Verification email sent' })
  async resendVerification(@CurrentUser() user: User): Promise<{ message: string }> {
    if (user.emailVerified) {
      return { message: 'Email is already verified.' };
    }
    await this.authService.sendVerificationEmail(user);
    return { message: 'Verification email sent. Please check your inbox.' };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Logout; clears cookies and revokes refresh token' })
  async logout(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ message: string }> {
    const refreshToken = dto.refreshToken ?? req.cookies?.[REFRESH_TOKEN_COOKIE];
    if (refreshToken) await this.authService.logout(refreshToken);
    clearAuthCookies(res);
    return { message: 'Logged out' };
  }

  @Public()
  @Get('verify-email')
  @ApiOperation({ summary: 'Verify email via token in query' })
  async verifyEmail(@Query('token') token: string) {
    await this.authService.verifyEmail(token);
    return { message: 'Email verified' };
  }

  @Public()
  @Post('forgot-password')
  @ApiOperation({ summary: 'Request password reset email' })
  @ApiResponse({ status: 200, description: 'If account exists, reset email sent' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Public()
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password with token from email' })
  @ApiResponse({ status: 200, description: 'Password reset successful' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Public()
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  @ApiOperation({ summary: 'Redirect to Google OAuth' })
  async googleAuth() {
    // Guard redirects to Google
  }

  @Public()
  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  @ApiOperation({ summary: 'Google OAuth callback' })
  async googleCallback(
    @Req() req: { user?: User; query?: { state?: string } },
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = req.user;
    if (!user) throw new UnauthorizedException('Google auth failed');
    const tokens = await this.authService.issueTokensForUser(user);
    const payload = {
      user: { id: user.id, email: user.email, roles: user.roles, phoneNumber: user.phoneNumber },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    };
    const frontendUrl = process.env.FRONTEND_URL || req.query?.state;
    if (frontendUrl) {
      const base = (typeof frontendUrl === 'string' ? frontendUrl : '').replace(/\/$/, '');
      const params = new URLSearchParams({
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
        user: JSON.stringify(payload.user),
      });
      return res.redirect(`${base}/auth/callback?${params.toString()}`);
    }
    return payload;
  }
}
