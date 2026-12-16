import type { MediaPurpose } from '@bora-marca/contracts';

import type { Actor } from '../authz/actor.js';
import type { MediaAssetRow } from './media-assets.repository.js';

/** Resultado da autorização de upload no contexto (negócio, solicitação ou reivindicação). */
export interface MediaUploadContext {
  /** Obrigatório para mídia de negócio/catálogo; nulo para anexo ou evidência sem negócio. */
  readonly businessId: string | null;
}

/**
 * Autorização de mídia por contexto. A task dona de cada contexto registra o seu resolvedor: `TASK-005` (negócio,
 * serviço, produto), `TASK-006` (evidência de reivindicação) e `TASK-009` (anexo de solicitação). O resolvedor
 * confere membership/ownership e a cota do contexto, lançando `DomainError` quando nega. Finalidade sem
 * resolvedor registrado responde como indisponível.
 */
export interface MediaContextResolver {
  readonly purposes: readonly MediaPurpose[];
  authorizeUpload(
    actor: Actor,
    purpose: MediaPurpose,
    contextId: string,
  ): Promise<MediaUploadContext>;
  /** Leitura por quem não é o dono do upload (ex.: membro do negócio, cliente da solicitação, moderação). */
  canView(actor: Actor, asset: MediaAssetRow): Promise<boolean>;
}

export const MEDIA_CONTEXT_RESOLVERS = Symbol('MEDIA_CONTEXT_RESOLVERS');
