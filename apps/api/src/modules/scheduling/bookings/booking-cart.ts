import { Inject, Injectable } from '@nestjs/common';
import { type CartLineInput, summarizeCart } from '@bora-marca/contracts';

import type { DbOrTx } from '../../../database/client.js';
import { staffUnavailable, unbookable } from './booking.errors.js';
import { BookingRepository, type ServiceRow } from './booking.repository.js';

export interface CartItem {
  readonly item: ServiceRow;
  readonly quantity: number;
  readonly durationMinutes: number;
}

export interface Cart {
  /** Com duração primeiro: o primeiro dá o nome, o local e a política do horário. */
  readonly lines: readonly CartItem[];
  readonly timed: readonly CartItem[];
  readonly summary: ReturnType<typeof summarizeCart>;
  /** Tempo ocupado na agenda, com o intervalo; zero quando nada tem duração. */
  readonly length: number;
}

/** Confere o carrinho contra o catálogo de agora e diz quem pode atender. */
@Injectable()
export class BookingCart {
  constructor(@Inject(BookingRepository) private readonly repo: BookingRepository) {}

  /** O que o negócio oferece agora: serviços se a agenda está ligada, o resto se o catálogo aparece. */
  async offered(businessId: string, db?: DbOrTx): Promise<ServiceRow[]> {
    const services = (await this.repo.acceptsScheduling(businessId, db))
      ? await this.repo.items(businessId, db)
      : [];
    return [...services, ...(await this.repo.products(businessId, db))];
  }

  async resolve(businessId: string, input: readonly CartLineInput[], db?: DbOrTx): Promise<Cart> {
    const offered = await this.offered(businessId, db);
    const lines = input.map(({ itemId, quantity }) => {
      const item = offered.find((row) => row.id === itemId);
      if (!item) throw unbookable();
      const durationMinutes = item.action === 'book' ? (item.durationMinutes ?? 0) : 0;
      return { item, quantity, durationMinutes };
    });
    lines.sort((a, b) => b.durationMinutes - a.durationMinutes);
    const timed = lines.filter((line) => line.durationMinutes > 0);
    const summary = summarizeCart(
      lines.map(({ item, quantity, durationMinutes }) => ({
        quantity,
        durationMinutes,
        priceType: item.priceType,
        priceMinMinor: item.priceMinMinor,
        priceMaxMinor: item.priceMaxMinor,
      })),
    );
    const buffer = Math.max(0, ...timed.map((line) => line.item.bufferMinutes));
    return { lines, timed, summary, length: timed.length ? summary.durationMinutes + buffer : 0 };
  }

  /**
   * Profissionais a tentar, em ordem fixa para os locks não se cruzarem: quem faz tudo o que tem duração.
   * `[null]` é a capacidade geral do negócio.
   */
  async candidates(cart: Cart, requested: string | null, db: DbOrTx): Promise<(string | null)[]> {
    let ids: string[] | null = null;
    for (const { item } of cart.timed) {
      const linked: string[] = (await this.repo.itemStaff(item.id, db)).map((member) => member.id);
      if (linked.length === 0) {
        if (await this.repo.itemPaused(item.id, db)) return [];
        continue;
      }
      ids = ids ? ids.filter((id) => linked.includes(id)) : linked;
    }
    if (requested) {
      if (!ids?.includes(requested)) throw staffUnavailable();
      return [requested];
    }
    return ids ? [...ids].sort() : [null];
  }
}
