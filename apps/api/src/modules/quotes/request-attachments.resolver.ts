import { Inject, Injectable } from '@nestjs/common';
import type { MediaPurpose } from '@bora-marca/contracts';

import { notFound } from '../../common/errors.js';
import type { Actor } from '../authz/actor.js';
import type { MediaContextResolver, MediaUploadContext } from '../media/media-context.port.js';
import { RequestRepository } from './request.repository.js';

/** Foto de pedido: `contextId` é o pedido e só o cliente envia, antes do aceite. */
@Injectable()
export class RequestAttachmentResolver implements MediaContextResolver {
  readonly purposes: readonly MediaPurpose[] = ['request_attachment'];

  constructor(@Inject(RequestRepository) private readonly requests: RequestRepository) {}

  async authorizeUpload(
    actor: Actor,
    _purpose: MediaPurpose,
    contextId: string,
  ): Promise<MediaUploadContext> {
    const row = await this.requests.find(contextId);
    if (
      !row ||
      row.customerUserId !== actor.userId ||
      !['submitted', 'viewed', 'quoted'].includes(row.status)
    ) {
      throw notFound();
    }
    return { businessId: null };
  }

  /** Quem não é o dono do envio vê pelo pedido, não pela mídia. */
  canView(): Promise<boolean> {
    return Promise.resolve(false);
  }
}
