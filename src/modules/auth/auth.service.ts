import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { RefreshToken } from './entities/refresh-token.entity';
import { VerificationToken } from './entities/verification-token.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { MailService } from './mail.service';
import { RbacService } from '../rbac/rbac.service';
import { AppLoggerService } from '../../common/logger/logger.service';
import { LoginLockoutService } from './login-lockout.service';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
    private readonly logger: AppLoggerService,
    private readonly loginLockout: LoginLockoutService,
    private readonly rbac: RbacService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
    @InjectRepository(VerificationToken)
    private readonly verificationTokenRepo: Repository<VerificationToken>,
    @InjectRepository(PasswordResetToken)
    private readonly passwordResetTokenRepo: Repository<PasswordResetToken>,
  ) {
    this.logger.setContext(AuthService.name);
  }

  async register(data: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    roles?: string[];
  }): Promise<{ user: User; tokens: TokenPair }> {
    this.logger.log(`Register attempt: ${data.email}`);
    const user = await this.usersService.create({
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      phoneNumber: data.phoneNumber,
      roles: data.roles,
      emailVerified: false,
    });
    await this.sendVerificationEmail(user);
    const tokens = await this.issueTokens(user);
    this.logger.log(`User registered: ${user.id}`);
    return { user, tokens };
  }

  async login(
    email: string,
    password: string,
    sessionInfo?: { deviceId?: string; deviceFingerprint?: string; rememberMe?: boolean },
  ): Promise<{ user: User; tokens: TokenPair }> {
    const normalized = email.trim().toLowerCase();
    await this.loginLockout.throwIfLocked(normalized);

    const user = await this.usersService.findByEmail(email);
    if (!user) {
      await this.loginLockout.recordFailure(normalized);
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.passwordHash) {
      await this.loginLockout.recordFailure(normalized);
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      await this.loginLockout.recordFailure(normalized);
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.loginLockout.clear(normalized);
    const tokens = await this.issueTokens(user, sessionInfo, sessionInfo?.rememberMe);
    return { user, tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const payload = await this.verifyRefreshToken(refreshToken);
    if (!payload) throw new UnauthorizedException('Invalid or expired refresh token');
    const user = await this.usersService.findById(payload.sub);
    if (!user) throw new UnauthorizedException('User not found');
    await this.revokeRefreshToken(refreshToken);
    return this.issueTokens(user, undefined, false);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.revokeRefreshToken(refreshToken);
  }

  async verifyEmail(token: string): Promise<void> {
    const vt = await this.verificationTokenRepo.findOne({
      where: { token },
      relations: ['user'],
    });
    if (!vt || vt.expiresAt < new Date())
      throw new BadRequestException('Link expired or already used');
    await this.usersService.markEmailVerified(vt.userId);
    await this.verificationTokenRepo.delete(vt.id);
  }

  /** Request password reset: create token, send email. Always returns success to avoid email enumeration. */
  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(email);
    const PASSWORD_RESET_TTL_MINUTES = 60;
    if (user?.passwordHash) {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000);
      await this.passwordResetTokenRepo.save(
        this.passwordResetTokenRepo.create({ userId: user.id, token, expiresAt }),
      );
      const appUrl = this.config.get('APP_URL', 'http://localhost:3000');
      const base = appUrl.replace(/\/$/, '');
      const resetUrl = `${base}/reset-password?token=${token}`;
      await this.mailService.sendPasswordReset(user.email, resetUrl, PASSWORD_RESET_TTL_MINUTES);
    }
    return { message: 'If an account exists with this email, you will receive a password reset link.' };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const pr = await this.passwordResetTokenRepo.findOne({
      where: { token },
      relations: ['user'],
    });
    if (!pr || pr.expiresAt < new Date())
      throw new BadRequestException('Reset link expired or invalid');
    await this.usersService.updatePassword(pr.userId, newPassword);
    await this.passwordResetTokenRepo.delete(pr.id);
    return { message: 'Password has been reset. You can log in with your new password.' };
  }

  async sendVerificationEmail(user: User): Promise<void> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await this.verificationTokenRepo.save(
      this.verificationTokenRepo.create({ userId: user.id, token, expiresAt }),
    );
    const frontendUrl = this.config.get<string>('FRONTEND_URL') || this.config.get<string>('APP_URL', 'http://localhost:3001');
    const base = frontendUrl.replace(/\/$/, '');
    const verifyUrl = `${base}/verify-email?token=${token}`;
    await this.mailService.sendVerification(user.email, verifyUrl);
  }

  async validateUser(payload: JwtPayload): Promise<User | null> {
    return this.usersService.findById(payload.sub);
  }

  async issueTokensForUser(
    user: User,
    sessionInfo?: { deviceId?: string; deviceFingerprint?: string },
    activeRole?: string | null,
  ): Promise<TokenPair> {
    return this.issueTokens(user, sessionInfo, false, activeRole);
  }

  /** Issue new tokens with the given role as active (for multi-role users). Validates user has the role. */
  async switchRole(userId: string, role: string): Promise<TokenPair> {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    const roles = user.roles ?? [];
    if (!roles.includes(role)) {
      throw new BadRequestException(`You do not have the role: ${role}`);
    }
    return this.issueTokens(user, undefined, false, role);
  }

  private async issueTokens(
    user: User,
    sessionInfo?: { deviceId?: string; deviceFingerprint?: string },
    rememberMe?: boolean,
    activeRole?: string | null,
  ): Promise<TokenPair> {
    const roles = user.roles ?? [];
    const permissions = await this.rbac.getPermissionCodesForUser(user.id);
    const chosenRole = activeRole ?? roles[0] ?? null;
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles,
      permissions,
      type: 'access',
      activeRole: chosenRole,
    };
    const accessExpires = this.config.get('JWT_ACCESS_EXPIRES_IN', '15m');
    const refreshExpires = rememberMe === true
      ? '30d'
      : (this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'));
    const accessToken = this.jwtService.sign(
      { ...payload, type: 'access' },
      { expiresIn: accessExpires },
    );
    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { secret: this.config.get('JWT_REFRESH_SECRET'), expiresIn: refreshExpires },
    );
    const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date();
    const match = refreshExpires.match(/^(\d+)([dm])$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (match[2] === 'd') expiresAt.setDate(expiresAt.getDate() + n);
      else expiresAt.setMinutes(expiresAt.getMinutes() + n);
    } else {
      expiresAt.setDate(expiresAt.getDate() + 7);
    }
    await this.refreshTokenRepo.save(
      this.refreshTokenRepo.create({
        userId: user.id,
        tokenHash: hash,
        expiresAt,
        deviceId: sessionInfo?.deviceId ?? null,
        deviceFingerprint: sessionInfo?.deviceFingerprint ?? null,
      }),
    );
    const expiresInSec = typeof accessExpires === 'string'
      ? (accessExpires.endsWith('m') ? parseInt(accessExpires, 10) * 60 : 900)
      : 900;
    return { accessToken, refreshToken, expiresIn: expiresInSec };
  }

  private async verifyRefreshToken(token: string): Promise<JwtPayload | null> {
    try {
      const secret = this.config.get('JWT_REFRESH_SECRET');
      const payload = this.jwtService.verify<JwtPayload & { type: string }>(token, {
        secret,
      });
      if (payload.type !== 'refresh') return null;
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      const stored = await this.refreshTokenRepo.findOne({
        where: { tokenHash: hash, revoked: false },
      });
      if (!stored || stored.expiresAt < new Date()) return null;
      return {
        sub: payload.sub,
        email: '',
        roles: (payload as { roles?: string[] }).roles ?? [],
        permissions: (payload as { permissions?: string[] }).permissions ?? [],
      };
    } catch {
      return null;
    }
  }

  private async revokeRefreshToken(token: string): Promise<void> {
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await this.refreshTokenRepo.update({ tokenHash: hash }, { revoked: true });
  }
}
