import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min, Max, MaxLength } from 'class-validator';

export class CreateMediaDto {
  @ApiProperty({ example: 'profile.jpg', description: 'Original filename' })
  @IsString()
  @MaxLength(255)
  filename: string;

  @ApiPropertyOptional({ example: 'image/jpeg' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  mimeType?: string;

  @ApiPropertyOptional({ example: 102400, description: 'Expected size in bytes' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(524288000)
  sizeBytes?: number;

  @ApiPropertyOptional({ example: 'avatar', description: 'Context: avatar, logo, document, etc.' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  context?: string;
}
