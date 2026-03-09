import { Injectable, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { UserRole } from './entities/user-role.entity';
import { Role } from '../rbac/entities/role.entity';

const USER_ROLES_RELATION: string[] = ['userRoles', 'userRoles.role'];

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    return this.userRepo.findOne({
      where: { emailNormalized: normalized },
      relations: USER_ROLES_RELATION,
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { id },
      relations: USER_ROLES_RELATION,
    });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { googleId },
      relations: USER_ROLES_RELATION,
    });
  }

  async create(data: {
    email: string;
    password?: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    roles?: string[];
    googleId?: string;
    avatarUrl?: string;
    emailVerified?: boolean;
    companyId?: string;
  }): Promise<User> {
    const normalized = data.email.trim().toLowerCase();
    const existing = await this.findByEmail(data.email);
    if (existing) throw new ConflictException('Email already registered');

    const roleCodes = data.roles?.length ? data.roles : ['CANDIDATE'];
    const roles = await this.roleRepo.find({
      where: { code: In(roleCodes) },
    });
    if (roles.length !== roleCodes.length) {
      const found = new Set(roles.map((r) => r.code));
      const missing = roleCodes.filter((c) => !found.has(c));
      throw new BadRequestException(`Invalid role(s): ${missing.join(', ')}`);
    }
    const phoneNorm = data.phoneNumber
      ? data.phoneNumber.replace(/\D/g, '').slice(-15)
      : null;

    const user = this.userRepo.create({
      email: data.email.trim(),
      emailNormalized: normalized,
      firstName: data.firstName ?? null,
      lastName: data.lastName ?? null,
      phoneNumber: data.phoneNumber?.trim() || null,
      phoneNormalized: phoneNorm,
      googleId: data.googleId ?? null,
      avatarUrl: data.avatarUrl ?? null,
      emailVerified: data.emailVerified ?? false,
      emailVerifiedAt: data.emailVerified ? new Date() : null,
      companyId: data.companyId ?? null,
    });
    if (data.password) {
      user.passwordHash = await bcrypt.hash(data.password, 10);
    } else {
      user.passwordHash = null;
    }
    const saved = await this.userRepo.save(user);
    await this.userRoleRepo.save(
      roles.map((role) =>
        this.userRoleRepo.create({ userId: saved.id, roleId: role.id }),
      ),
    );
    return this.findById(saved.id) as Promise<User>;
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.userRepo.update(userId, {
      emailVerified: true,
      emailVerifiedAt: new Date(),
    });
  }

  async updateGoogleProfile(
    userId: string,
    googleId: string,
    avatarUrl: string | null,
  ): Promise<void> {
    await this.userRepo.update(userId, {
      googleId,
      avatarUrl,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    });
  }

  async updatePassword(userId: string, newPassword: string): Promise<void> {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.userRepo.update(userId, { passwordHash });
  }
}
