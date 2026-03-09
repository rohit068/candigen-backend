import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from './entities/user.entity';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async me(@CurrentUser() user: User & { activeRole?: string | null }) {
    const full = await this.usersService.findById(user.id);
    if (!full) return null;
    const name = [full.firstName, full.lastName].filter(Boolean).join(' ') || full.email;
    return {
      id: full.id,
      email: full.email,
      firstName: full.firstName,
      lastName: full.lastName,
      name,
      roles: full.roles,
      companyId: full.companyId,
      emailVerified: full.emailVerified,
      activeRole: user.activeRole ?? full.roles?.[0] ?? null,
    };
  }
}
