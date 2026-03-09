import { Injectable, HttpStatus } from '@nestjs/common';
import { HttpException } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const LOCKOUT_PREFIX = 'login_lockout:';

interface LockoutEntry {
  count: number;
  lockedUntil: Date | null;
}

@Injectable()
export class LoginLockoutService {
  private readonly memoryStore = new Map<string, LockoutEntry>();

  constructor(private readonly redis: RedisService) {}

  private key(emailNormalized: string): string {
    return LOCKOUT_PREFIX + emailNormalized.trim().toLowerCase();
  }

  async isLockedOut(emailNormalized: string): Promise<{ locked: true; retryAfterSeconds: number } | { locked: false }> {
    const key = this.key(emailNormalized);
    let entry: LockoutEntry | undefined;

    if (this.redis.isAvailable()) {
      const raw = await this.redis.getClient()!.get(key);
      if (raw) {
        try {
          const o = JSON.parse(raw) as { count: number; lockedUntil: string | null };
          entry = { count: o.count, lockedUntil: o.lockedUntil ? new Date(o.lockedUntil) : null };
        } catch {
          entry = undefined;
        }
      }
    } else {
      entry = this.memoryStore.get(key);
    }

    if (!entry) return { locked: false };
    if (entry.lockedUntil && entry.lockedUntil > new Date()) {
      const retryAfterSeconds = Math.ceil((entry.lockedUntil.getTime() - Date.now()) / 1000);
      return { locked: true, retryAfterSeconds };
    }
    if (entry.lockedUntil) {
      await this.clear(emailNormalized);
      return { locked: false };
    }
    return { locked: false };
  }

  async recordFailure(emailNormalized: string): Promise<void> {
    const key = this.key(emailNormalized);
    let entry: LockoutEntry;

    if (this.redis.isAvailable()) {
      const raw = await this.redis.getClient()!.get(key);
      entry = raw
        ? (() => {
            try {
              const o = JSON.parse(raw) as { count: number; lockedUntil: string | null };
              return { count: o.count, lockedUntil: o.lockedUntil ? new Date(o.lockedUntil) : null };
            } catch {
              return { count: 0, lockedUntil: null };
            }
          })()
        : { count: 0, lockedUntil: null };
    } else {
      entry = this.memoryStore.get(key) ?? { count: 0, lockedUntil: null };
    }

    entry.count += 1;
    if (entry.count >= MAX_ATTEMPTS) {
      entry.lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
    }

    const ttlSeconds = entry.lockedUntil
      ? Math.ceil((entry.lockedUntil.getTime() - Date.now()) / 1000) + 60
      : 900;

    if (this.redis.isAvailable()) {
      const client = this.redis.getClient()!;
      await client.setex(
        key,
        Math.max(ttlSeconds, 60),
        JSON.stringify({
          count: entry.count,
          lockedUntil: entry.lockedUntil?.toISOString() ?? null,
        }),
      );
    } else {
      this.memoryStore.set(key, entry);
    }
  }

  async clear(emailNormalized: string): Promise<void> {
    const key = this.key(emailNormalized);
    if (this.redis.isAvailable()) {
      await this.redis.getClient()!.del(key);
    } else {
      this.memoryStore.delete(key);
    }
  }

  async throwIfLocked(emailNormalized: string): Promise<void> {
    const result = await this.isLockedOut(emailNormalized);
    if (result.locked) {
      const minutesLeft = Math.ceil(result.retryAfterSeconds / 60);
      throw new HttpException(
        {
          message: `Too many attempts. Try after ${minutesLeft} minutes`,
          retryAfterSeconds: result.retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
