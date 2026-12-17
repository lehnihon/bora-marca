import { Inject, Injectable } from '@nestjs/common';
import { MAX_REQUEST_ATTACHMENTS, type RequestAttachments } from '@bora-marca/contracts';

import { notFound } from '../../common/errors.js';
import type { Actor } from '../authz/actor.js';
import { MediaAssetsRepository } from '../media/media-assets.repository.js';
import { MediaService } from '../media/media.service.js';
import { OBJECT_STORAGE, type ObjectStoragePort } from '../media/storage/object-storage.port.js';
import { actionNotAllowed, attachmentNotReady, attachmentsFull } from './request.errors.js';
import { RequestRepository, type RequestRow } from './request.repository.js';
import { RequestAttachmentsRepository } from './request-attachments.repository.js';

const URL_TTL_SECONDS = 300;
/** Antes do aceite o cliente ainda pode mexer nas fotos. */
const EDITABLE = ['submitted', 'viewed', 'quoted'];

/** Quem pode ver o pedido: o cliente e, quando há negócio atendendo, quem o administra. */
export async function canSeeRequest(
  requests: RequestRepository,
  actor: Actor,
  row: RequestRow,
): Promise<boolean> {
  if (row.customerUserId === actor.userId) return true;
  if (!row.businessId) return false;
  return (await requests.managerIds(row.businessId)).includes(actor.userId);
}

@Injectable()
export class RequestAttachmentsService {
  constructor(
    @Inject(RequestRepository) private readonly requests: RequestRepository,
    @Inject(RequestAttachmentsRepository) private readonly repo: RequestAttachmentsRepository,
    @Inject(MediaAssetsRepository) private readonly assets: MediaAssetsRepository,
    @Inject(MediaService) private readonly media: MediaService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
  ) {}

  async list(actor: Actor, requestId: string): Promise<RequestAttachments> {
    const row = await this.visible(actor, requestId);
    return this.snapshot(row, actor);
  }

  async add(actor: Actor, requestId: string, mediaId: string): Promise<RequestAttachments> {
    const row = await this.mine(actor, requestId);
    const asset = await this.assets.findById(mediaId);
    if (
      !asset ||
      asset.purpose !== 'request_attachment' ||
      asset.ownerUserId !== actor.userId ||
      asset.status !== 'ready'
    ) {
      throw attachmentNotReady();
    }
    if (!(await this.repo.add(requestId, mediaId, actor.userId, MAX_REQUEST_ATTACHMENTS))) {
      throw attachmentsFull(MAX_REQUEST_ATTACHMENTS);
    }
    return this.snapshot(row, actor);
  }

  async remove(actor: Actor, requestId: string, mediaId: string): Promise<RequestAttachments> {
    const row = await this.mine(actor, requestId);
    if (!(await this.repo.remove(requestId, mediaId))) throw notFound();
    await this.media.discard(mediaId);
    return this.snapshot(row, actor);
  }

  private async visible(actor: Actor, requestId: string): Promise<RequestRow> {
    const row = await this.requests.find(requestId);
    if (!row || !(await canSeeRequest(this.requests, actor, row))) throw notFound();
    return row;
  }

  /** Só o cliente, e só antes do aceite, altera as fotos. */
  private async mine(actor: Actor, requestId: string): Promise<RequestRow> {
    const row = await this.visible(actor, requestId);
    if (row.customerUserId !== actor.userId) throw notFound();
    if (!EDITABLE.includes(row.status)) throw actionNotAllowed();
    return row;
  }

  private async snapshot(row: RequestRow, actor: Actor): Promise<RequestAttachments> {
    const links = await this.repo.list(row.id);
    const items = await Promise.all(
      links.map(async ({ mediaId }) => {
        const variants = await this.assets.listVariants(mediaId);
        const variant = variants.find((item) => item.variantKey === 'request_720') ?? variants[0];
        if (!variant) return null;
        const signed = await this.storage.createDownloadUrl({
          key: variant.storageKey,
          expiresInSeconds: URL_TTL_SECONDS,
        });
        return { mediaId, url: signed.url, urlExpiresAt: signed.expiresAt.toISOString() };
      }),
    );
    return {
      items: items.filter((item) => item !== null),
      canEdit: row.customerUserId === actor.userId && EDITABLE.includes(row.status),
    };
  }
}
