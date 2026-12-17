import { Inject, Injectable } from '@nestjs/common';
import type { PointRule, PointsSummary } from '@bora-marca/contracts';

import type { DbOrTx } from '../../database/client.js';
import type { Actor } from '../authz/actor.js';
import { GamificationRepository } from './gamification.repository.js';
import { FEATURED, isCommunityFeatured } from './community-featured.js';
import { type Fact, plan, punctual, recurrences, RULES } from './point-rules.js';

/**
 * O extrato é conciliado com os fatos quando é lido (e, na TASK-027, antes de usar um crédito): repetir não
 * duplica, e uma origem que deixou de valer vira lançamento de estorno.
 */
@Injectable()
export class GamificationService {
  constructor(@Inject(GamificationRepository) private readonly repo: GamificationRepository) {}

  async summary(actor: Actor): Promise<PointsSummary> {
    return this.repo.transaction(async (tx) => {
      const { rows, all, points, current } = await this.sync(actor.userId, tx);
      const next = all.find((level) => level.sortOrder > current.sortOrder);
      return {
        points,
        level: { code: current.code, name: current.name },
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
