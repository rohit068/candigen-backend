import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsIn } from 'class-validator';

const ALLOWED_ROLES = ['CANDIDATE', 'COMPANY_ADMIN', 'COLLEGE_ADMIN', 'SUPER_ADMIN'] as const;

export class SwitchRoleDto {
  @ApiProperty({ description: 'Role to switch to (must be one of user’s roles)', enum: ALLOWED_ROLES })
  @IsString()
  @IsIn(ALLOWED_ROLES)
  role: string;
}
