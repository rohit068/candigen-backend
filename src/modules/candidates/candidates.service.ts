import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { CandidateProfile } from './entities/candidate-profile.entity';
import { UpdateCandidateProfileDto } from './dto/update-candidate-profile.dto';
import { MediaService } from '../media/media.service';
import { PaymentsService } from '../payments/payments.service';

const FREE_TIER_MONTHLY_LIMIT = 3;

@Injectable()
export class CandidatesService {
  constructor(
    @InjectRepository(CandidateProfile)
    private readonly profileRepo: Repository<CandidateProfile>,
    private readonly mediaService: MediaService,
    private readonly paymentsService: PaymentsService,
  ) {}



  /**
   * Get candidate profile for the given user (own profile).
   */
  async getProfile(userId: string): Promise<CandidateProfile | null> {
    return this.profileRepo.findOne({
      where: { userId },
      relations: { profilePhoto: true, resume: true },
    });
  }

  /**
   * Create or update candidate profile. Frontend sends uuidFilename + metadata for profile photo/resume (files already uploaded via presigned URL); we save metadata in media and link IDs.
   */
  async upsertProfile(
    userId: string,
    dto: UpdateCandidateProfileDto,
  ): Promise<CandidateProfile> {
    let profile = await this.profileRepo.findOne({ where: { userId } });
    if (!profile) {
      profile = this.profileRepo.create({ userId });
    }

    // Profile photo: find or create media by s3Key (uuidFilename). Client uploads via presigned URL then sends key here; we create the media row and link.
    if (dto.profilePhoto) {
      const media = await this.mediaService.findOrCreateByS3Key(
        dto.profilePhoto.uuidFilename,
        {
          filename: dto.profilePhoto.filename,
          mimeType: dto.profilePhoto.mimeType,
          sizeBytes: dto.profilePhoto.sizeBytes,
        },
        userId,
      );
      await this.mediaService.updateMetadata(media.id, {
        filename: dto.profilePhoto.filename,
        mimeType: dto.profilePhoto.mimeType ?? undefined,
        sizeBytes: dto.profilePhoto.sizeBytes,
      });
      profile.profilePhotoId = media.id;
    }

    // Resume: same flow — find or create by s3Key, then link
    if (dto.resume) {
      const media = await this.mediaService.findOrCreateByS3Key(
        dto.resume.uuidFilename,
        {
          filename: dto.resume.filename,
          mimeType: dto.resume.mimeType,
          sizeBytes: dto.resume.sizeBytes,
        },
        userId,
      );
      await this.mediaService.updateMetadata(media.id, {
        filename: dto.resume.filename,
        mimeType: dto.resume.mimeType ?? undefined,
        sizeBytes: dto.resume.sizeBytes,
      });
      profile.resumeId = media.id;
    }

    profile.experienceYears = dto.experienceYears;
    profile.currentStatus = dto.currentStatus;
    profile.targetRole = dto.targetRole;
    profile.domain = dto.domain ?? profile.domain ?? null;
    profile.preferredLanguages = dto.preferredLanguages;
    profile.skills = dto.skills ?? profile.skills ?? null;
    profile.linkedinUrl = dto.linkedinUrl ?? profile.linkedinUrl ?? null;
    profile.collegeName = dto.collegeName ?? profile.collegeName ?? null;
    profile.graduationYear = dto.graduationYear ?? profile.graduationYear ?? null;
    await this.profileRepo.save(profile);
    return this.profileRepo.findOne({
      where: { id: profile.id },
      relations: { profilePhoto: true, resume: true },
    }) as Promise<CandidateProfile>;
  }
}
