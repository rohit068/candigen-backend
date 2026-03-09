import { Controller, Put, Get, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { CandidatesService } from './candidates.service';
import { UpdateCandidateProfileDto } from './dto/update-candidate-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('candidates')
@Controller('candidates')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CandidatesController {
  constructor(private readonly candidatesService: CandidatesService) {}

  @Get('profile')
  @RequirePermissions('candidates:read')
  @ApiOperation({ summary: 'Get current candidate profile' })
  async getProfile(@CurrentUser() user: User) {
    return this.candidatesService.getProfile(user.id);
  }

  @Put('profile')
  @RequirePermissions('candidates:write')
  @ApiOperation({ summary: 'Create or update candidate profile. Send metadata only; profile photo/resume use uuidFilename from presigned URL flow.' })
  async updateProfile(
    @CurrentUser() user: User,
    @Body() dto: UpdateCandidateProfileDto,
  ) {
    return this.candidatesService.upsertProfile(user.id, dto);
  }
}
