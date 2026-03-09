import {
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  IsArray,
  IsInt,
  Min,
  Max,
  MaxLength,
  ArrayMaxSize,
  ArrayMinSize,
  Matches,
  ValidateNested,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ExperienceYears,
  CurrentStatus,
  TargetRole,
  PreferredLanguage,
} from '../enums/candidate-profile.enums';
import { ProfileMediaDto } from './profile-media.dto';

export class UpdateCandidateProfileDto {
  @ApiPropertyOptional({
    description: 'Profile picture: uuidFilename (from presigned URL) + metadata. File is already uploaded via that URL; we save metadata and link to profile.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileMediaDto)
  profilePhoto?: ProfileMediaDto;

  @ApiProperty({ enum: ExperienceYears, description: 'Experience level: Fresher / 0-1 / 1-3 / 3-5 / 5+' })
  @IsEnum(ExperienceYears)
  experienceYears: ExperienceYears;

  @ApiProperty({ enum: CurrentStatus, description: 'Student / Employed / Unemployed' })
  @IsEnum(CurrentStatus)
  currentStatus: CurrentStatus;

  @ApiProperty({ enum: TargetRole, description: 'Target role (e.g. Software Engineer)' })
  @IsEnum(TargetRole)
  targetRole: TargetRole;

  @ApiPropertyOptional({
    description: 'Domain (e.g. Technology). Omit or null for students (NA).',
    example: 'Technology',
  })
  @IsOptional()
  @ValidateIf((o) => o.domain != null)
  @IsString()
  @MaxLength(64)
  domain?: string | null;

  @ApiProperty({
    enum: PreferredLanguage,
    isArray: true,
    description: 'Preferred interview language(s); at least one required',
  })
  @IsArray()
  @IsEnum(PreferredLanguage, { each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  preferredLanguages: PreferredLanguage[];

  @ApiPropertyOptional({
    description: 'Skills (max 20)',
    example: ['React', 'Node.js', 'Python'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  skills?: string[];

  @ApiPropertyOptional({ example: 'https://linkedin.com/in/username', description: 'Must start with linkedin.com' })
  @IsOptional()
  @IsUrl()
  @Matches(/^https?:\/\/(www\.)?linkedin\.com\/.+/i, {
    message: 'linkedin_url must start with linkedin.com',
  })
  linkedinUrl?: string;

  @ApiPropertyOptional({
    description: 'Resume: uuidFilename (from presigned URL) + metadata. File already uploaded via that URL; we save metadata and link to profile.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileMediaDto)
  resume?: ProfileMediaDto;

  @ApiPropertyOptional({ description: 'College name (if student)', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  collegeName?: string;

  @ApiPropertyOptional({ description: 'Graduation year (academic)', minimum: 1990, maximum: 2035 })
  @IsOptional()
  @IsInt()
  @Min(1990)
  @Max(2035)
  graduationYear?: number;
}
