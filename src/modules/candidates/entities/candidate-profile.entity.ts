import { Entity, Column, OneToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../database/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { Media } from '../../media/entities/media.entity';
import {
  ExperienceYears,
  CurrentStatus,
  TargetRole,
  PreferredLanguage,
} from '../enums/candidate-profile.enums';

@Entity('candidate_profiles')
export class CandidateProfile extends BaseEntity {
  @Column({ type: 'uuid', unique: true })
  userId: string;

  /** Media id for profile photo (JPG/PNG, 200×200px, max 2MB). */
  @Column({ type: 'uuid', nullable: true })
  profilePhotoId: string | null;

  @Column({ type: 'varchar', nullable: true })
  experienceYears: ExperienceYears | null;

  @Column({ type: 'varchar', nullable: true })
  currentStatus: CurrentStatus | null;

  @Column({ type: 'varchar', nullable: true })
  targetRole: TargetRole | null;

  /** Domain (e.g. Technology). NA for students. */
  @Column({ type: 'varchar', nullable: true })
  domain: string | null;

  /** Preferred languages (English / Hindi / Hinglish). */
  @Column({ type: 'jsonb', nullable: true })
  preferredLanguages: PreferredLanguage[] | null;

  /** Max 20 skills. */
  @Column({ type: 'jsonb', nullable: true })
  skills: string[] | null;

  @Column({ type: 'varchar', nullable: true })
  linkedinUrl: string | null;

  /** Media id for resume (PDF/DOC/DOCX, max 5MB). */
  @Column({ type: 'uuid', nullable: true })
  resumeId: string | null;

  @Column({ type: 'varchar', nullable: true })
  collegeName: string | null;

  @Column({ type: 'int', nullable: true })
  graduationYear: number | null;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToOne(() => Media, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'profilePhotoId' })
  profilePhoto: Media | null;

  @OneToOne(() => Media, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'resumeId' })
  resume: Media | null;
}
