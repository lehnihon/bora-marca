import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, sql } from 'drizzle-orm';

import type { CursorKey } from '../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  businessClaims,
  businesses,
  businessMembers,
  claimVerifications,
  cities,
  mediaAssets,
  user,
} from '../../database/schema/index.js';

export type ClaimRow = typeof businessClaims.$inferSelect;
export type VerificationRow = typeof claimVerifications.$inferSelect;

export const ACTIVE_STATUSES = [
  'started',
  'pending_contact_verification',
  'pending_manual_review',
] as const;

@Injectable()
export class ClaimsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  /** Perfil visível que pode ser reivindicado, travado até o fim da transação. */
  async lockProfile(slug: string, tx: DbOrTx) {
    const [row] = await tx
      .select({ business: businesses })
      .from(businesses)
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .where(
        and(
          eq(businesses.slug, slug),
          eq(businesses.moderationStatus, 'approved'),
          eq(cities.status, 'active'),
          isNull(businesses.deletedAt),
          isNull(businesses.publicSourceOptOutAt),
        ),
      )
      .for('update', { of: businesses });
    return row?.business;
  }

  async business(businessId: string, db: DbOrTx = this.db) {
    const [row] = await db.select().from(businesses).where(eq(businesses.id, businessId));
    return row;
  }

  async find(claimId: string, db: DbOrTx = this.db): Promise<ClaimRow | undefined> {
    const [row] = await db.select().from(businessClaims).where(eq(businessClaims.id, claimId));
    return row;
  }

  async lock(claimId: string, tx: DbOrTx): Promise<ClaimRow | undefined> {
    const [row] = await tx
      .select()
      .from(businessClaims)
      .where(eq(businessClaims.id, claimId))
      .for('update');
    return row;
  }

  async activeFor(businessId: string, db: DbOrTx): Promise<ClaimRow | undefined> {
    const [row] = await db
      .select()
      .from(businessClaims)
      .where(
        and(
          eq(businessClaims.businessId, businessId),
          inArray(businessClaims.status, [...ACTIVE_STATUSES]),
        ),
      );
    return row;
  }

  /** Reivindicações sem andamento há um dia não podem prender o perfil. */
  expireStale(businessId: string, before: Date, tx: DbOrTx) {
    return tx
      .update(businessClaims)
      .set({ status: 'expired', updatedAt: new Date() })
      .where(
        and(
          eq(businessClaims.businessId, businessId),
          inArray(businessClaims.status, ['started', 'pending_contact_verification']),
          lt(businessClaims.updatedAt, before),
        ),
      )
      .returning({ id: businessClaims.id });
  }

  async insert(businessId: string, userId: string, tx: DbOrTx): Promise<ClaimRow> {
    const [row] = await tx
      .insert(businessClaims)
      .values({ businessId, claimantUserId: userId, submittedAt: new Date() })
      .returning();
    if (!row) throw new Error('claim not inserted');
    return row;
  }

  async update(
    claim: ClaimRow,
    values: Partial<typeof businessClaims.$inferInsert>,
    tx: DbOrTx,
  ): Promise<ClaimRow> {
    const [row] = await tx
      .update(businessClaims)
      .set({ ...values, version: claim.version + 1, updatedAt: new Date() })
      .where(eq(businessClaims.id, claim.id))
      .returning();
    if (!row) throw new Error('claim not updated');
    return row;
  }

  async setClaimState(
    businessId: string,
    claimState: 'unclaimed' | 'pending' | 'claimed',
    tx: DbOrTx,
  ): Promise<void> {
    await tx
      .update(businesses)
      .set({ claimState, version: sql`${businesses.version} + 1`, updatedAt: new Date() })
      .where(eq(businesses.id, businessId));
  }

  async grantOwnership(businessId: string, userId: string, tx: DbOrTx): Promise<void> {
    const now = new Date();
    await tx
      .insert(businessMembers)
      .values({ businessId, userId, role: 'owner', status: 'active', joinedAt: now })
      .onConflictDoUpdate({
        target: [businessMembers.businessId, businessMembers.userId],
        set: { role: 'owner', status: 'active', joinedAt: now, updatedAt: now },
      });
  }

  async pendingVerification(claimId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(claimVerifications)
      .where(
        and(eq(claimVerifications.claimId, claimId), eq(claimVerifications.status, 'pending')),
      );
    return row;
  }

  async latestEvidence(claimId: string, db: DbOrTx = this.db) {
    const [row] = await db
      .select()
      .from(claimVerifications)
      .where(
        and(
          eq(claimVerifications.claimId, claimId),
          eq(claimVerifications.method, 'manual_evidence'),
        ),
      )
      .orderBy(desc(claimVerifications.createdAt))
      .limit(1);
    return row;
  }

  cancelPending(claimId: string, tx: DbOrTx) {
    return tx
      .update(claimVerifications)
      .set({ status: 'cancelled', updatedAt: new Date() })
      .where(
        and(eq(claimVerifications.claimId, claimId), eq(claimVerifications.status, 'pending')),
      );
  }

  async insertVerification(
    values: typeof claimVerifications.$inferInsert,
    tx: DbOrTx,
  ): Promise<VerificationRow> {
    const [row] = await tx.insert(claimVerifications).values(values).returning();
    if (!row) throw new Error('verification not inserted');
    return row;
  }

  async updateVerification(
    id: string,
    values: Partial<typeof claimVerifications.$inferInsert>,
    tx: DbOrTx,
  ): Promise<void> {
    await tx
      .update(claimVerifications)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(claimVerifications.id, id));
  }

  /** Códigos emitidos desde `since` por destino, por endereço de rede e pela conta. */
  async recentCodes(
    keys: { destinationHash: string; ipHash: string; deviceHash: string; userId: string },
    since: Date,
    tx: DbOrTx,
  ) {
    const otp = and(eq(claimVerifications.method, 'otp'), gte(claimVerifications.createdAt, since));
    // Uma consulta por vez: a transação usa uma única conexão.
    const [destination] = await tx
      .select({ total: count() })
      .from(claimVerifications)
      .where(and(otp, eq(claimVerifications.destinationHash, keys.destinationHash)));
    const [network] = await tx
      .select({ total: count() })
      .from(claimVerifications)
      .where(and(otp, eq(claimVerifications.requesterIpHash, keys.ipHash)));
    const [device] = await tx
      .select({ total: count() })
      .from(claimVerifications)
      .where(and(otp, eq(claimVerifications.requesterDeviceHash, keys.deviceHash)));
    const [account] = await tx
      .select({ total: count() })
      .from(claimVerifications)
      .innerJoin(businessClaims, eq(businessClaims.id, claimVerifications.claimId))
      .where(and(otp, eq(businessClaims.claimantUserId, keys.userId)));
    return {
      destination: destination?.total ?? 0,
      network: network?.total ?? 0,
      device: device?.total ?? 0,
      account: account?.total ?? 0,
    };
  }

  /** Serializa a contagem por destino entre reivindicações diferentes. */
  async lockDestination(destinationHash: string, tx: DbOrTx): Promise<void> {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${destinationHash}))`);
  }

  mine(userId: string) {
    return this.db
      .select()
      .from(businessClaims)
      .where(eq(businessClaims.claimantUserId, userId))
      .orderBy(desc(businessClaims.createdAt))
      .limit(50);
  }

  /** Fila do revisor; devolve `limit + 1` linhas, das mais antigas. */
  queue(limit: number, after: CursorKey | null) {
    const at = sql`date_trunc('milliseconds', ${businessClaims.createdAt})`;
    return this.db
      .select({ claim: businessClaims })
      .from(businessClaims)
      .where(
        and(
          eq(businessClaims.status, 'pending_manual_review'),
          after
            ? sql`(${at}, ${businessClaims.id}) > (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(at), asc(businessClaims.id))
      .limit(limit + 1);
  }

  async claimant(userId: string) {
    const [row] = await this.db
      .select({ name: user.name, email: user.email })
      .from(user)
      .where(eq(user.id, userId));
    return row;
  }

  async evidenceMedia(mediaId: string, db: DbOrTx) {
    const [row] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, mediaId));
    return row;
  }
}
