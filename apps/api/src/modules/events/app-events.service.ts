import { Inject, Injectable } from '@nestjs/common';
import type { AppEventRequest } from '@bora-marca/contracts';

import { notFound } from '../../common/errors.js';
import type { Actor } from '../authz/actor.js';
import { AppEventsRepository } from './app-events.repository.js';

/** Registra eventos de produto da própria pessoa (ADR 0019). Nunca altera a contratação. */
@Injectable()
export class AppEventsService {
  constructor(@Inject(AppEventsRepository) private readonly repo: AppEventsRepository) {}

  async record(actor: Actor, input: AppEventRequest): Promise<{ recorded: true }> {
    if (!(await this.repo.isCustomerOf(actor.userId, input))) throw notFound();
    await this.repo.record(actor.userId, input);
    return { recorded: true };
  }
}
