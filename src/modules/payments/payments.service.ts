import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subscription } from './entities/subscription.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
  ) {}

  async findAll(): Promise<Subscription[]> {
    return this.subscriptionRepo.find();
  }

  /** True if user has an active (Pro) subscription. */
  async hasActivePro(userId: string): Promise<boolean> {
    const now = new Date();
    const count = await this.subscriptionRepo.count({
      where: {
        userId,
        status: 'active',
      },
    });
    if (count === 0) return false;
    const sub = await this.subscriptionRepo.findOne({
      where: { userId, status: 'active' },
      order: { expiresAt: 'DESC' },
    });
    return sub != null && (sub.expiresAt == null || sub.expiresAt > now);
  }
}
