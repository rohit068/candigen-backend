import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export interface PresignedUploadOptions {
  bucket: string;
  key: string;
  contentType?: string;
  expiresIn?: number;
}

export interface SignedDownloadOptions {
  bucket: string;
  key: string;
  expiresIn?: number;
  responseContentDisposition?: string;
}

@Injectable()
export class S3Service {
  private readonly client: S3Client | null = null;
  private readonly defaultBucket: string;
  private readonly defaultExpiresUpload: number;
  private readonly defaultExpiresDownload: number;

  constructor(private readonly config: ConfigService) {
    this.defaultBucket = this.config.get<string>('AWS_S3_BUCKET', '');
    this.defaultExpiresUpload = this.config.get<number>('AWS_S3_UPLOAD_EXPIRES', 3600);
    this.defaultExpiresDownload = this.config.get<number>('AWS_S3_DOWNLOAD_EXPIRES', 3600);

    const region = this.config.get<string>('AWS_REGION');
    const accessKeyId = this.config.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('AWS_SECRET_ACCESS_KEY');

    if (region && accessKeyId && secretAccessKey) {
      this.client = new S3Client({
        region,
        credentials: { accessKeyId, secretAccessKey },
      });
    }
  }

  isConfigured(): boolean {
    return this.client != null;
  }

  /**
   * Returns a presigned URL for client-side PUT upload.
   * Client must use PUT with the same Content-Type (if provided).
   */
  async getPresignedUploadUrl(options: PresignedUploadOptions): Promise<string> {
    if (!this.client) {
      throw new Error('S3 is not configured. Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.');
    }
    const bucket = options.bucket || this.defaultBucket;
    const expiresIn = options.expiresIn ?? this.defaultExpiresUpload;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: options.key,
      ContentType: options.contentType ?? undefined,
    });

    return getSignedUrl(this.client, command, { expiresIn });
  }

  /**
   * Upload a buffer directly to S3 (e.g. when receiving file in multipart).
   */
  async uploadBuffer(
    bucket: string,
    key: string,
    body: Buffer,
    contentType?: string,
  ): Promise<void> {
    if (!this.client) {
      throw new Error('S3 is not configured. Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.');
    }
    await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType ?? undefined,
      }),
    );
  }

  /**
   * Get object body as Buffer (e.g. for server-side PDF parsing).
   */
  async getObjectBuffer(bucket: string, key: string): Promise<Buffer> {
    if (!this.client) {
      throw new Error('S3 is not configured. Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.');
    }
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    const response = await this.client.send(command);
    const stream = response.Body;
    if (!stream) {
      throw new Error('Empty object body');
    }
    const chunks: Uint8Array[] = [];
    for await (const chunk of stream as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  /**
   * Returns a signed URL for downloading/viewing the object.
   */
  async getSignedDownloadUrl(options: SignedDownloadOptions): Promise<string> {
    if (!this.client) {
      throw new Error('S3 is not configured. Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.');
    }
    const bucket = options.bucket || this.defaultBucket;
    const expiresIn = options.expiresIn ?? this.defaultExpiresDownload;

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: options.key,
      ResponseContentDisposition: options.responseContentDisposition,
    });

    return getSignedUrl(this.client, command, { expiresIn });
  }
}
