import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../../../database/entities/base.entity';

/**
 * Stores media metadata only. Files are in S3; tables reference this entity by id (mediaId).
 * Use MediaService to get presigned upload URL and signed download URL.
 */
@Entity('media')
export class Media extends BaseEntity {
  /** S3 object key (e.g. media/{uuid}/{filename}) */
  @Column()
  s3Key: string;

  @Column({ default: 'default' })
  bucket: string;

  @Column()
  filename: string;

  @Column({ type: 'varchar', nullable: true })
  mimeType: string | null;

  @Column({ type: 'int', nullable: true })
  sizeBytes: number | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  createdById: string | null;

  @Column({ type: 'varchar', nullable: true })
  context: string | null;
}
