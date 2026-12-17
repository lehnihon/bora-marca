import { Inject, Injectable } from '@nestjs/common';

import type { DbOrTx } from '../../database/client.js';
import type { EntitlementChange } from '../notifications/events.js';
import { OutboxRepository } from '../notifications/outbox.repository.js';

interface Subject {
  readonly id: string;
  readonly userId: string;
  readonly businessId: string | null;
  readonly version: number;
}

/**
 * Publica `subscription.entitlement_changed` na mesma transação da mudança do plano (ativação, renovação,
 * cancelamento, expiração). Quem consome (mídia pública Pro, aviso ao titular) reage depois, com retry.
 * `version` deve ser a do registro já alterado, para repetir a mesma mudança não duplicar o evento.
 */
@Injectable()
export class EntitlementEvents {
  constructor(@Inject(OutboxRepository) private readonly outbox: OutboxRepository) {}

  async emit(change: EntitlementChange, row: Subject, tx: DbOrTx): Promise<void> {
    await this.outbox.append(
      {
        type: 'subscription.entitlement_changed',
        subscriptionId: row.id,
        recipientUserId: row.userId,
        businessId: row.businessId,
        change,
        cityId: null,
        version: row.version,
      },
      tx,
    );
  }
}
