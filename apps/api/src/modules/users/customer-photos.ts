import { Inject, Injectable } from '@nestjs/common';
import type { MediaPurpose } from '@bora-marca/contracts';
import { and, eq, inArray, isNull } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { mediaAssets, mediaVariants, userProfiles } from '../../database/schema/index.js';
import type { Actor } from '../authz/actor.js';
import { mediaNotFound } from '../media/media.errors.js';
import type { MediaContextResolver, MediaUploadContext } from '../media/media-context.port.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from '../media/storage/object-storage.port.js';

const URL_TTL_SECONDS = 900;

/**
 * Foto do usuário (ADR 0023). Só o dono envia; quem mais pode vê-la é decidido por quem monta a resposta
 * (reserva confirmada ou proposta aceita), nunca por consulta direta à mídia.
 */
@Injectable()
export class CustomerPhotos implements MediaContextResolver {
  readonly purposes: readonly MediaPurpose[] = ['customer_photo'];

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
  ) {}

  async authorizeUpload(
    actor: Actor,
    _purpose: MediaPurpose,
    contextId: string,
  ): Promise<MediaUploadContext> {
    const [own] = await this.db
      .select({ id: userProfiles.id })
      .from(userProfiles)
      .where(and(eq(userProfiles.id, contextId), eq(userProfiles.userId, actor.userId)));
    if (!own) throw mediaNotFound();
    return { businessId: null };
  }

  canView(): Promise<boolean> {
    return Promise.resolve(false);
  }

  /** URL assinada do derivado maior, por usuário; quem não tem foto fica de fora. */
  async urls(userIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.db
      .select({ userId: userProfiles.userId, key: mediaVariants.storageKey })
      .from(userProfiles)
      .innerJoin(mediaAssets, eq(mediaAssets.id, userProfiles.photoMediaId))
      .innerJoin(
        mediaVariants,
        and(eq(mediaVariants.mediaId, mediaAssets.id), eq(mediaVariants.variantKey, 'avatar_256')),
      )
      .where(
        and(
          inArray(userProfiles.userId, [...userIds]),
          eq(mediaAssets.status, 'ready'),
          isNull(userProfiles.deletedAt),
        ),
      );
    return new Map(
      await Promise.all(
        rows.map(async ({ userId, key }) => {
          const signed = await this.storage.createDownloadUrl({
            key,
            expiresInSeconds: URL_TTL_SECONDS,
          });
          return [userId, signed.url] as const;
        }),
      ),
    );
  }
}
