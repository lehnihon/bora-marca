import { Inject, Injectable } from '@nestjs/common';

import type { Sweep } from '../notifications/sweep.js';
import { CreditService } from './credit.service.js';

@Injectable()
export class CreditRechargeSweep implements Sweep {
  constructor(@Inject(CreditService) private readonly credits: CreditService) {}

  run(now: Date): Promise<void> {
    return this.credits.recharge(now);
  }
}
