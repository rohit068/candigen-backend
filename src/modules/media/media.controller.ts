import { Controller, Post, Body, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { MediaService, CreateMediaResult } from './media.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload-url')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get presigned upload URL and UUID filename only; client uploads to S3, then sends uuidFilename + metadata on profile update' })
  async createForUpload(
    @Body() dto: CreateMediaDto,
    @CurrentUser() user: User,
  ): Promise<CreateMediaResult> {
    return this.mediaService.createForUpload(dto, user.id);
  }

  @Get('signed-url')
  @Public()
  @ApiOperation({ summary: 'Get signed URL by UUID filename (from presigned URL response)' })
  @ApiQuery({ name: 'key', description: 'uuidFilename (s3Key) returned from POST /media/upload-url' })
  async getSignedUrlByKey(@Query('key') key: string): Promise<{ url: string }> {
    const url = await this.mediaService.getSignedUrlByUuidFilename(key);
    return { url };
  }

  @Get(':id/signed-url')
  @Public()
  @ApiOperation({ summary: 'Get signed URL to view/download media by Media id' })
  async getSignedUrl(@Param('id') id: string): Promise<{ url: string }> {
    const url = await this.mediaService.getSignedUrl(id);
    return { url };
  }
}
