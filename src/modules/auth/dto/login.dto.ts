import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength, IsOptional, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { IsEmailFormat } from '../../../common/validators/email-format.validator';
import { normalizeEmail } from '../../../common/validators/email-normalize';

export class LoginDto {
  @ApiProperty({ example: 'user@example.com', maxLength: 254 })
  @IsEmailFormat({ message: 'Invalid email format' })
  @MaxLength(254, { message: 'Invalid email format' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? normalizeEmail(value) : value))
  email: string;

  @ApiProperty({ example: 'SecurePass123!' })
  @IsString()
  @MinLength(1)
  password: string;

  @ApiPropertyOptional({ description: 'If true, refresh token expires in 30 days; otherwise 7 days' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === 1)
  @IsBoolean()
  rememberMe?: boolean;

  @ApiPropertyOptional({ description: 'Device identifier for session tracking' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  deviceId?: string;

  @ApiPropertyOptional({ description: 'Device fingerprint for session tracking' })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  deviceFingerprint?: string;
}
