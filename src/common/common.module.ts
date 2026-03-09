import { Global, Module } from '@nestjs/common';
import { AppLoggerService } from './logger/logger.service';
import { S3Service } from './s3/s3.service';

@Global()
@Module({
  providers: [AppLoggerService, S3Service],
  exports: [AppLoggerService, S3Service],
})
export class CommonModule {}
