import { Inject, Injectable } from '@nestjs/common';
import type { MediaKind, MediaPurpose } from '@bora-marca/contracts';
import { and, asc, eq, lt, sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { mediaAssets, mediaVariants } from '../../database/schema/index.js';

export type MediaAssetRow = typeof mediaAssets.$inferSelect;
export type MediaVariantRow = typeof mediaVariants.$inferSelect;

export interface NewPendingMedia {
  /** Gerado pelo service: compõe a chave do upload antes do insert. */
  readonly id: string;
  readonly ownerUserId: string;
  readonly businessId: string | null;
  readonly purpose: MediaPurpose;
  readonly mediaKind: MediaKind;
  readonly storageProvider: 'local' | 'spaces';
  readonly storageKey: string;
  readonly altText: string | null;
  readonly uploadExpiresAt: Date;
}

export interface ProcessedMaster {
  readonly storageKey: string;
  readonly mimeType: string;
  readonly byteSize: number;
  readonly width: number | null;
  readonly height: number | null;
  readonly checksumSha256: string;
}

export interface ProcessedVariant {
  readonly variantKey: string;
  readonly format: string;
  readonly storageKey: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly byteSize: number;
  readonly checksumSha256: string;
}

/** Persistência de `media_assets`/`media_variants`. Transições são condicionais ao estado atual (idempotência). */
@Injectable()
export class MediaAssetsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async countPendingByOwner(ownerUserId: string): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(mediaAssets)
      .where(
        and(eq(mediaAssets.ownerUserId, ownerUserId), eq(mediaAssets.status, 'pending_upload')),
      );
    return row?.count ?? 0;
  }

  async insertPending(input: NewPendingMedia): Promise<MediaAssetRow> {
    const [row] = await this.db.insert(mediaAssets).values(input).returning();
    if (!row) throw new Error('media insert returned no row');
    return row;
  }

  async findById(id: string): Promise<MediaAssetRow | undefined> {
    return this.db.query.mediaAssets.findFirst({ where: eq(mediaAssets.id, id) });
  }

  async setAltText(id: string, altText: string): Promise<void> {
    await this.db
      .update(mediaAssets)
      .set({ altText, updatedAt: sql`now()` })
      .where(eq(mediaAssets.id, id));
  }

  async markDeleted(id: string): Promise<void> {
    await this.db
      .update(mediaAssets)
      .set({ status: 'deleted', deletedAt: sql`now()`, updatedAt: sql`now()` })
      .where(eq(mediaAssets.id, id));
  }

  /** Todos os derivados, privados e públicos; quem só mostra ao dono filtra por `storageScope`. */
  async listVariants(mediaId: string): Promise<MediaVariantRow[]> {
    return this.db
      .select()
      .from(mediaVariants)
      .where(eq(mediaVariants.mediaId, mediaId))
      .orderBy(asc(mediaVariants.width), asc(mediaVariants.variantKey));
  }

  /** `pending_upload` → `processing`; `undefined` se a mídia já saiu desse estado (complete repetido). */
  async startProcessing(id: string): Promise<MediaAssetRow | undefined> {
    const [row] = await this.db
      .update(mediaAssets)
      .set({ status: 'processing', uploadedAt: sql`now()`, updatedAt: sql`now()` })
      .where(and(eq(mediaAssets.id, id), eq(mediaAssets.status, 'pending_upload')))
      .returning();
    return row;
  }

  /**
   * Grava master e variantes e marca `ready`, numa transação. Só vale a partir de `processing`: um segundo
   * processamento do mesmo id não duplica variantes nem reescreve uma mídia já resolvida.
   */
  async markReady(
    id: string,
    master: ProcessedMaster,
    variants: readonly ProcessedVariant[],
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [updated] = await tx
        .update(mediaAssets)
        .set({
          ...master,
          status: 'ready',
          failureReason: null,
          processedAt: sql`now()`,
          updatedAt: sql`now()`,
        })
        .where(and(eq(mediaAssets.id, id), eq(mediaAssets.status, 'processing')))
        .returning({ id: mediaAssets.id });
      if (!updated) return false;
      await tx.delete(mediaVariants).where(eq(mediaVariants.mediaId, id));
      if (variants.length > 0) {
        await tx.insert(mediaVariants).values(
          variants.map((variant) => ({
            ...variant,
            mediaId: id,
            storageScope: 'private' as const,
          })),
        );
      }
      return true;
    });
  }

  /** `pending_upload`/`processing` → `rejected` (conteúdo inválido) ou `failed` (erro de infraestrutura). */
  async markUnusable(
    id: string,
    status: 'rejected' | 'failed',
    failureReason: string,
  ): Promise<boolean> {
    const [row] = await this.db
      .update(mediaAssets)
      .set({ status, failureReason, processedAt: sql`now()`, updatedAt: sql`now()` })
      .where(
        and(eq(mediaAssets.id, id), sql`${mediaAssets.status} IN ('pending_upload', 'processing')`),
      )
      .returning({ id: mediaAssets.id });
    return row !== undefined;
  }

  /** Uploads nunca concluídos cujo prazo passou (lifecycle, FR-MEDIA-008). */
  async findExpiredPending(now: Date, limit: number): Promise<MediaAssetRow[]> {
    return this.db
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.status, 'pending_upload'), lt(mediaAssets.uploadExpiresAt, now)))
      .orderBy(asc(mediaAssets.uploadExpiresAt))
      .limit(limit);
  }

  /** Exclusão lógica condicional; o objeto físico é removido pelo service. */
  async markDeletedIfPending(id: string): Promise<boolean> {
    const [row] = await this.db
      .update(mediaAssets)
      .set({ status: 'deleted', deletedAt: sql`now()`, updatedAt: sql`now()` })
      .where(and(eq(mediaAssets.id, id), eq(mediaAssets.status, 'pending_upload')))
      .returning({ id: mediaAssets.id });
    return row !== undefined;
  }
}
