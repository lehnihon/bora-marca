import { Inject, Injectable } from '@nestjs/common';
import type {
  ActivateProviderUnlock,
  AdminPointLedger,
  Medal,
  PointReversal,
  PointRule,
  PointsSummary,
  ProviderUnlock,
} from '@bora-marca/contracts';

import type { DbOrTx } from '../../database/client.js';
import { conflict, fieldInvalid, notFound } from '../../common/errors.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { BusinessAccess } from '../businesses/management/business-access.js';
import { GamificationRepository } from './gamification.repository.js';
import { FEATURED, isCommunityFeatured } from './community-featured.js';
import { type Fact, plan, punctual, recurrences, RULES } from './point-rules.js';

/** Por `sort_order` do nível; Bronze e Prata não aparecem ao público. */
const MEDALS: Readonly<Record<number, Medal>> = { 3: 'gold', 4: 'platinum', 5: 'diamond' };

/**
 * O extrato é conciliado com os fatos quando é lido (e, na TASK-027, antes de usar um crédito): repetir não
 * duplica, e uma origem que deixou de valer vira lançamento de estorno.
 */
@Injectable()
export class GamificationService {
  constructor(
    @Inject(GamificationRepository) private readonly repo: GamificationRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  /** Liberações do fornecedor: a de nível 3 vale 30 dias e ativa 2 fotos extras por 7 dias em um negócio. */
  async unlocks(actor: Actor): Promise<ProviderUnlock[]> {
    const now = Date.now();
    return (await this.repo.unlocks(actor.userId)).map(({ unlock, endsAt }) => ({
      id: unlock.id,
      expiresAt: unlock.expiresAt.toISOString(),
      status: unlock.activatedAt
        ? 'activated'
        : unlock.expiresAt.getTime() > now
          ? 'available'
          : 'expired',
      photoBonusEndsAt: endsAt ? endsAt.toISOString() : null,
    }));
  }

  async activateUnlock(actor: Actor, id: string, input: ActivateProviderUnlock) {
    return this.repo.transaction(async (tx) => {
      const unlock = await this.repo.unlock(actor.userId, id, tx);
      if (!unlock) throw notFound();
      await this.access.assertManages(actor, input.businessId, tx);
      const now = new Date();
      if (unlock.activatedAt) throw conflict('Esta liberação já foi usada.');
      if (unlock.expiresAt <= now) throw conflict('Esta liberação expirou.');
      await this.repo.lockBusiness(input.businessId, tx);
      if ((await this.repo.activeBonus(input.businessId, now, tx)) + 2 > 2) {
        throw conflict('O negócio já tem fotos extras vigentes; o limite é de 2 ao mesmo tempo.');
      }
      const endsAt = await this.repo.activate(
        unlock.id,
        {
          businessId: input.businessId,
          featureKey: 'profile_photo_bonus',
          amount: 2,
          startsAt: now,
          endsAt: new Date(now.getTime() + 7 * 86_400_000),
          grantedByUserId: actor.userId,
          reason: 'Liberação temporária de fornecedor (nível 3)',
        },
        now,
        tx,
      );
      return { photoBonusEndsAt: endsAt.toISOString() };
    });
  }

  /** Extrato de uma conta para a equipe, já conciliado. */
  async adminLedger(userEmail: string): Promise<AdminPointLedger> {
    return this.repo.transaction(async (tx) => {
      const holder = await this.repo.userByEmail(userEmail, tx);
      if (!holder) {
        throw fieldInvalid('userEmail', 'unknown_user', 'Não há conta com esse e-mail.');
      }
      return this.ledgerView(holder.id, tx);
    });
  }

  /** Estorno manual: lançamento compensatório, uma vez por origem, com motivo na auditoria. */
  async reverse(actor: Actor, input: PointReversal): Promise<AdminPointLedger> {
    return this.repo.transaction(async (tx) => {
      const found = await this.repo.transactionById(input.transactionId, tx);
      if (!found) throw notFound();
      const { rows } = await this.sync(found.userId, tx);
      const taken = rows.some((row) => row.reversesTransactionId === found.id);
      if (taken || found.transactionType === 'reversal') {
        throw conflict('Este lançamento já foi estornado ou é um estorno.');
      }
      await this.repo.append(
        [
          {
            userId: found.userId,
            points: -found.points,
            transactionType: 'reversal',
            eventType: found.eventType,
            sourceEventKey: `reversal:${found.sourceEventKey}`,
            occurredAt: found.occurredAt,
            reversesTransactionId: found.id,
          },
        ],
        tx,
      );
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: 'points_reversed',
          targetType: 'point_transaction',
          targetId: found.id,
          reason: input.reason,
        },
        tx,
      );
      return this.ledgerView(found.userId, tx);
    });
  }

  private async ledgerView(userId: string, tx: DbOrTx): Promise<AdminPointLedger> {
    const { rows, points } = await this.sync(userId, tx);
    const reversed = new Set(rows.map((row) => row.reversesTransactionId));
    return {
      points,
      entries: rows.slice(0, 50).map((row) => ({
        id: row.id,
        points: row.points,
        rule: (row.transactionType === 'reversal' ? 'reversal' : row.eventType) as PointRule,
        createdAt: row.createdAt.toISOString(),
        reversible: row.transactionType !== 'reversal' && !reversed.has(row.id),
      })),
    };
  }

  async summary(actor: Actor): Promise<PointsSummary> {
    return this.repo.transaction(async (tx) => {
      const { rows, all, points, current } = await this.sync(actor.userId, tx);
      const next = all.find((level) => level.sortOrder > current.sortOrder);
      return {
        points,
        level: { code: current.code, name: current.name, order: current.sortOrder },
        levels: all.map((level) => ({
          order: level.sortOrder,
          name: level.name,
          minimumPoints: level.minimumLifetimePoints,
        })),
        nextLevel: next ? { name: next.name, minimumPoints: next.minimumLifetimePoints } : null,
        entries: rows.slice(0, 50).map((row) => ({
          id: row.id,
          points: row.points,
          rule: (row.transactionType === 'reversal' ? 'reversal' : row.eventType) as PointRule,
          createdAt: row.createdAt.toISOString(),
        })),
      };
    });
  }

  /** Medalha de cada negócio com dono em Ouro ou acima. Leitura pública: não escreve nada. */
  async medals(businessIds: readonly string[]): Promise<ReadonlyMap<string, Medal>> {
    const [points, all] = await Promise.all([
      this.repo.ownerPoints(businessIds),
      this.repo.levels(),
    ]);
    const found = new Map<string, Medal>();
    for (const [businessId, total] of points) {
      const reached = all.filter((level) => level.minimumLifetimePoints <= total);
      const medal = MEDALS[reached.at(-1)?.sortOrder ?? 1];
      if (medal) found.set(businessId, medal);
    }
    return found;
  }

  /**
   * Selo `community_featured` de um negócio, calculado na leitura. Usa os pontos já lançados do dono (o extrato é
   * conciliado quando ele abre os pontos), então não escreve nada numa página pública.
   */
  async communityFeatured(
    businessId: string,
    reviews: { average: number | null; count: number },
  ): Promise<boolean> {
    const since = new Date(Date.now() - FEATURED.windowDays * 86_400_000);
    const facts = await this.repo.featuredFacts(businessId, since);
    if (!facts.hasOwner) return false;
    const all = await this.repo.levels();
    const reached = all.filter((level) => level.minimumLifetimePoints <= facts.points);
    return isCommunityFeatured({
      levelOrder: reached.at(-1)?.sortOrder ?? 1,
      completedInWindow: facts.completed,
      reviewCount: reviews.count,
      reviewAverage: reviews.average,
      sanctioned: facts.sanctioned,
    });
  }

  lock(userId: string, tx: DbOrTx): Promise<void> {
    return this.repo.lock(userId, tx);
  }

  /** Concilia o extrato e registra níveis conquistados, na transação de quem chama. */
  async sync(userId: string, tx: DbOrTx) {
    await this.repo.lock(userId, tx);
    await this.reconcile(userId, tx);
    const rows = await this.repo.ledger(userId, tx);
    const all = await this.repo.levels(tx);
    const points = rows.reduce((total, row) => total + row.points, 0);
    const reached = all.filter((level) => level.minimumLifetimePoints <= points);
    const current = reached.at(-1) ?? all[0];
    if (!current) throw new Error('levels are not seeded');
    // Só a primeira conquista gera o fato; queda de nível não apaga.
    await this.repo.achieve(
      userId,
      reached.filter((level) => level.creditBonus > 0).map((level) => level.id),
      tx,
    );
    // A liberação de fornecedor nasce na primeira conquista do nível 3 e dura 30 dias.
    for (const level of reached.filter((item) => item.code === 'level_3')) {
      await this.repo.createUnlock(userId, level.id, new Date(Date.now() + 30 * 86_400_000), tx);
    }
    return { rows, all, points, current };
  }

  private async reconcile(userId: string, tx: DbOrTx): Promise<void> {
    const ledger = (await this.repo.ledger(userId, tx)).map((row) => ({
      id: row.id,
      type: row.transactionType,
      rule: row.eventType,
      key: row.sourceEventKey,
      points: row.points,
      at: row.occurredAt,
      reverses: row.reversesTransactionId,
    }));
    const { awards, reversals } = plan(await this.facts(userId, tx), ledger);
    await this.repo.append(
      [
        ...awards.map((fact) => ({
          userId,
          points: RULES[fact.rule].points,
          transactionType: 'earn' as const,
          eventType: fact.rule,
          sourceEventKey: fact.key,
          occurredAt: fact.at,
        })),
        ...reversals.map((entry) => ({
          userId,
          points: -entry.points,
          transactionType: 'reversal' as const,
          eventType: entry.rule,
          sourceEventKey: `reversal:${entry.key}`,
          occurredAt: entry.at,
          reversesTransactionId: entry.id,
        })),
      ],
      tx,
    );
  }

  private async facts(userId: string, tx: DbOrTx): Promise<Fact[]> {
    const owned = await this.repo.ownedBusinesses(userId, tx);
    const completions = await this.repo.completions(userId, tx);
    const reviewed = await this.repo.publishedReviews(userId, tx);
    const starts = await this.repo.starts(owned, userId, tx);
    const profiles = await this.repo.completeProfiles(owned, tx);
    const now = new Date();
    return [
      ...recurrences(completions),
      ...reviewed.map((row) => ({
        rule: 'review_published' as const,
        key: `review:${row.id}`,
        at: row.at,
      })),
      ...starts.flatMap((row) =>
        row.confirmed && row.at && punctual(row.confirmed, row.started)
          ? [{ rule: 'punctuality_confirmed' as const, key: `punctuality:${row.key}`, at: row.at }]
          : [],
      ),
      ...profiles.map((row) => ({
        rule: 'profile_completed' as const,
        key: `profile:${row.id}`,
        at: now,
      })),
    ];
  }
}
