import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min, Max, MaxLength } from 'class-validator';

/**
 * Metadata for a file already uploaded via presigned URL.
 * Frontend sends the uuidFilename returned from POST /media/upload-url plus metadata; we save it in media and link to profile.
 */
export class ProfileMediaDto {
  @ApiProperty({
    example: 'media/abc-123-def.jpg',
    description: 'UUID filename (s3Key) returned from POST /media/upload-url after client uploaded the file',
  })
  @IsString()
  @MaxLength(512)
  uuidFilename: string;

  @ApiProperty({ example: 'profile.jpg', description: 'Original filename' })
  @IsString()
  @MaxLength(255)
  filename: string;

  @ApiPropertyOptional({ example: 'image/jpeg' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  mimeType?: string;

  @ApiPropertyOptional({ example: 102400, description: 'Size in bytes' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5242880)
  sizeBytes?: number;
}
