import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { BaseEntity } from '../../../database/entities/base.entity';
import { Subscription } from '../../payments/entities/subscription.entity';
import { UserRole } from './user-role.entity';

@Entity('users')
export class User extends BaseEntity {
  @Column()
  email: string;

  @Index({ unique: true })
  @Column({ unique: true })
  emailNormalized: string;

  @Column({ type: 'varchar', nullable: true })
  phoneNumber: string | null;

  @Column({ type: 'varchar', nullable: true })
  phoneNormalized: string | null;

  @Column({ type: 'varchar', nullable: true })
  @Exclude()
  passwordHash: string | null;

  @Column({ type: 'varchar', nullable: true })
  firstName: string | null;

  @Column({ type: 'varchar', nullable: true })
  lastName: string | null;

  @Column({ default: false })
  emailVerified: boolean;

  @Column({ type: 'timestamp', nullable: true })
  emailVerifiedAt: Date | null;

  @Column({ type: 'varchar', nullable: true })
  googleId: string | null;

  @Column({ type: 'varchar', nullable: true })
  avatarUrl: string | null;

  @Column({ type: 'uuid', nullable: true })
  companyId: string | null;

  @Column({ type: 'uuid', nullable: true })
  collegeId: string | null;

  
  @OneToMany(() => UserRole, (ur) => ur.user, { cascade: true })
  userRoles: UserRole[];


  @OneToMany(() => Subscription, (s) => s.user)
  subscriptions: Subscription[];

  /** Role codes when userRoles[].role is loaded. */
  get roles(): string[] {
    return (this.userRoles ?? [])
      .map((ur) => ur.role?.code)
      .filter((c): c is string => Boolean(c));
  }
}
