import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Media } from './entities/media.entity';
import { S3Service } from '../../common/s3/s3.service';
import { CreateMediaDto } from './dto/create-media.dto';

/** Presigned URL call returns only upload URL and UUID filename (s3Key); client uses these to upload. */
export interface CreateMediaResult {
  uploadUrl: string;
  uuidFilename: string;
  expiresIn: number;
}

@Injectable()
export class MediaService {
  private readonly defaultBucket: string;
  private readonly uploadExpiresIn: number;

  constructor(
    @InjectRepository(Media)
    private readonly mediaRepo: Repository<Media>,
    private readonly s3: S3Service,
    private readonly config: ConfigService,
  ) {
    this.defaultBucket = this.config.get<string>('AWS_S3_BUCKET', 'default');
    this.uploadExpiresIn = this.config.get<number>('AWS_S3_UPLOAD_EXPIRES', 3600);
  }

  /**
   * Return only presigned URL and unique s3Key (uuidFilename). No media row is created here.
   * Client uploads file to S3 using the URL; then sends uuidFilename + metadata in candidate profile update;
   * backend creates the media record then and links it.
   */
  async createForUpload(
    dto: CreateMediaDto,
    _createdById?: string,
  ): Promise<CreateMediaResult> {
    const id = uuidv4();
    const ext = dto.filename.includes('.')
      ? dto.filename.slice(dto.filename.lastIndexOf('.'))
      : '';
    const s3Key = `media/${id}${ext}`;

    const uploadUrl = await this.s3.getPresignedUploadUrl({
      bucket: this.defaultBucket,
      key: s3Key,
      contentType: dto.mimeType ?? undefined,
      expiresIn: this.uploadExpiresIn,
    });

    return {
      uploadUrl,
      uuidFilename: s3Key,
      expiresIn: this.uploadExpiresIn,
    };
  }

  /**
   * Find media by the UUID filename (s3Key) returned from presigned URL.
   */
  async findOneByUuidFilename(uuidFilename: string): Promise<Media | null> {
    const s3Key = this.normalizeS3Key(uuidFilename);
    return this.mediaRepo.findOne({ where: { s3Key } });
  }

  /**
   * Normalize uuidFilename so "uuid.jpg" and "media/uuid.jpg" both resolve to the same key we use in S3.
   */
  private normalizeS3Key(uuidFilename: string): string {
    const trimmed = (uuidFilename || '').trim();
    if (trimmed.startsWith('media/')) return trimmed;
    return `media/${trimmed}`;
  }

  /**
   * Find media by s3Key or create a new record (when profile update sends uuidFilename after client uploaded via presigned URL).
   * Used when linking profile photo/resume so we don't require the row to exist before the profile update.
   */
  async findOrCreateByS3Key(
    uuidFilename: string,
    metadata: { filename: string; mimeType?: string; sizeBytes?: number },
    createdById: string,
  ): Promise<Media> {
    const s3Key = this.normalizeS3Key(uuidFilename);
    let media = await this.mediaRepo.findOne({ where: { s3Key } });
    if (media) {
      return media;
    }
    media = this.mediaRepo.create({
      s3Key,
      bucket: this.defaultBucket,
      filename: metadata.filename,
      mimeType: metadata.mimeType ?? null,
      sizeBytes: metadata.sizeBytes ?? null,
      createdById,
      context: null,
    });
    await this.mediaRepo.save(media);
    return media;
  }

  /**
   * Get a signed URL by Media id.
   */
  async getSignedUrl(
    mediaId: string,
    expiresIn?: number,
    responseContentDisposition?: string,
  ): Promise<string> {
    const media = await this.mediaRepo.findOne({ where: { id: mediaId } });
    if (!media) throw new NotFoundException('Media not found');
    return this.s3.getSignedDownloadUrl({
      bucket: media.bucket,
      key: media.s3Key,
      expiresIn,
      responseContentDisposition,
    });
  }

  /**
   * Get a signed URL by the UUID filename (s3Key) returned from presigned URL.
   */
  async getSignedUrlByUuidFilename(
    uuidFilename: string,
    expiresIn?: number,
    responseContentDisposition?: string,
  ): Promise<string> {
    const media = await this.findOneByUuidFilename(uuidFilename);
    if (!media) throw new NotFoundException('Media not found');
    return this.getSignedUrl(media.id, expiresIn, responseContentDisposition);
  }

  /**
   * Create a media record and upload the buffer to S3 (e.g. from multipart profile update).
   * Returns the created Media with id.
   */
  async createFromBuffer(
    buffer: Buffer,
    dto: CreateMediaDto,
    createdById?: string,
    context?: string,
  ): Promise<Media> {
    const id = uuidv4();
    const ext = dto.filename.includes('.')
      ? dto.filename.slice(dto.filename.lastIndexOf('.'))
      : '';
    const s3Key = `media/${id}${ext}`;

    await this.s3.uploadBuffer(
      this.defaultBucket,
      s3Key,
      buffer,
      dto.mimeType ?? undefined,
    );

    const media = this.mediaRepo.create({
      id,
      s3Key,
      bucket: this.defaultBucket,
      filename: dto.filename,
      mimeType: dto.mimeType ?? null,
      sizeBytes: dto.sizeBytes ?? buffer.length,
      createdById: createdById ?? null,
      context: context ?? null,
    });
    await this.mediaRepo.save(media);
    return media;
  }

  /**
   * Update media metadata (e.g. when linking to profile after upload).
   */
  async updateMetadata(
    mediaId: string,
    updates: { filename?: string; mimeType?: string; sizeBytes?: number },
  ): Promise<void> {
    const media = await this.mediaRepo.findOne({ where: { id: mediaId } });
    if (!media) throw new NotFoundException('Media not found');
    if (updates.filename != null) media.filename = updates.filename;
    if (updates.mimeType != null) media.mimeType = updates.mimeType;
    if (updates.sizeBytes != null) media.sizeBytes = updates.sizeBytes;
    await this.mediaRepo.save(media);
  }

  /**
   * Get media metadata by id.
   */
  async findOne(mediaId: string): Promise<Media | null> {
    return this.mediaRepo.findOne({ where: { id: mediaId } });
  }

  /**
   * Get media metadata or throw.
   */
  async findOneOrFail(mediaId: string): Promise<Media> {
    const media = await this.findOne(mediaId);
    if (!media) throw new NotFoundException('Media not found');
    return media;
  }
}
