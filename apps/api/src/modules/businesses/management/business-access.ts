import { Inject, Injectable } from '@nestjs/common';

import { notFound } from '../../../common/errors.js';
import type { DbOrTx } from '../../../database/client.js';
import type { Actor } from '../../authz/actor.js';
import { ManagementRepository } from './management.repository.js';

/** Regra única de quem administra um negócio; quem não administra recebe `404`. */
@Injectable()
export class BusinessAccess {
  constructor(@Inject(ManagementRepository) private readonly repo: ManagementRepository) {}

  async assertManages(actor: Actor, businessId: string, tx?: DbOrTx) {
    const managed = await this.repo.findManaged(actor.userId, businessId, tx);
    if (!managed) throw notFound();
    return managed.business;
  }
}
