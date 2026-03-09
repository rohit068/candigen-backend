import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { IsEmailFormat } from '../../../common/validators/email-format.validator';
import { IsStrongPassword } from '../../../common/validators/password.validator';
import { normalizeEmail } from '../../../common/validators/email-normalize';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com', maxLength: 254 })
  @IsEmailFormat({ message: 'Invalid email format' })
  @MaxLength(254, { message: 'Invalid email format' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? normalizeEmail(value) : value))
  email: string;

  @ApiProperty({
    example: 'SecurePass123!',
    minLength: 8,
    maxLength: 128,
    description: 'Min 8 chars, 1 uppercase, 1 number, 1 special char',
  })
  @IsString()
  @IsStrongPassword({ message: 'Password does not meet requirements' })
  @MaxLength(128, { message: 'Password does not meet requirements' })
  password: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @ApiProperty({ isArray: true, example: ['CANDIDATE'], description: 'Role codes from seeder' })
  @IsOptional()
  @IsString({ each: true })
  @MaxLength(32, { each: true })
  roles?: string[];
}
