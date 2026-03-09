import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class RefreshTokenDto {
  @ApiPropertyOptional({ description: 'Optional when using HTTP-only cookie (refreshToken cookie is used)' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  refreshToken?: string;
}
