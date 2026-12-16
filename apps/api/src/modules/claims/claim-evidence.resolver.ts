import { Inject, Injectable } from '@nestjs/common';
import type { MediaPurpose } from '@bora-marca/contracts';

import { notFound } from '../../common/errors.js';
import { hasAnyAdminRole } from '../authz/policies.js';
import type { Actor } from '../authz/actor.js';
import type { MediaContextResolver, MediaUploadContext } from '../media/media-context.port.js';
import { ACTIVE_STATUSES, ClaimsRepository } from './claims.repository.js';

/** Evidência de vínculo: só o solicitante envia e só a revisão lê. */
@Injectable()
export class ClaimEvidenceResolver implements MediaContextResolver {
  readonly purposes: readonly MediaPurpose[] = ['claim_evidence'];

  constructor(@Inject(ClaimsRepository) private readonly repo: ClaimsRepository) {}

  async authorizeUpload(
    actor: Actor,
    _purpose: MediaPurpose,
    contextId: string,
  ): Promise<MediaUploadContext> {
    const claim = await this.repo.find(contextId);
    if (
      !claim ||
      claim.claimantUserId !== actor.userId ||
      !(ACTIVE_STATUSES as readonly string[]).includes(claim.status)
    ) {
      throw notFound();
    }
    return { businessId: claim.businessId };
  }

  canView(actor: Actor): Promise<boolean> {
    return Promise.resolve(hasAnyAdminRole(actor, ['moderator', 'admin']));
  }
}
