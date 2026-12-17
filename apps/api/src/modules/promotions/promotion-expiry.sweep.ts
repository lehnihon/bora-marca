import { Inject, Injectable } from '@nestjs/common';

import type { Sweep } from '../notifications/sweep.js';
import { PromotionRepository } from './promotion.repository.js';

@Injectable()
export class PromotionExpirySweep implements Sweep {
  constructor(@Inject(PromotionRepository) private readonly repo: PromotionRepository) {}

  run(now: Date): Promise<void> {
    return this.repo.expire(now);
  }
}
