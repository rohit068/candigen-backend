import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/** Provides a Redis client when REDIS_URL is set. Used for session store, rate limiting, and login lockout. */
@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis | null = null;
  private disconnectOnDestroy = false;

  constructor(private readonly config: ConfigService) {
    const url = this.config.get<string>('REDIS_URL');
    if (url) {
      this.client = new Redis(url, { maxRetriesPerRequest: null });
      this.disconnectOnDestroy = true;
    }
  }

  getClient(): Redis | null {
    return this.client;
  }

  isAvailable(): boolean {
    return this.client != null;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.disconnectOnDestroy && this.client) {
      await this.client.quit();
      this.client = null;
    }
  }
}
