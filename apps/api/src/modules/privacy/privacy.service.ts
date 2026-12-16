import { Inject, Injectable } from '@nestjs/common';
import type {
  AdminProfileRequest,
  ProfileRequest,
  ProfileRequestReceipt,
  ReviewDecision,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../common/cursor.js';
import { FieldCrypto } from '../../common/field-crypto.js';
import { notFound } from '../../common/errors.js';
import { PageResult, toPage } from '../../common/page.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { invalidCursor } from '../businesses/location/neighborhoods.errors.js';
import { claimNotActive, profileHasOwner, tooManyRequests } from '../claims/claims.errors.js';
import { addBusinessDays } from './business-days.js';
import { PrivacyRepository, type PrivacyRow } from './privacy.repository.js';

const DUE_BUSINESS_DAYS = 2;
const MAX_PER_HOUR = 5;

/** Correção e oposição a dado público, sem exigir conta (FR-CATALOG-008, FR-CLAIM-003). */
@Injectable()
export class PrivacyService {
  private readonly crypto: FieldCrypto;

  constructor(
    @Inject(PrivacyRepository) private readonly repo: PrivacyRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.crypto = new FieldCrypto(config.authSecret);
  }

  async open(slug: string, input: ProfileRequest, ip: string): Promise<ProfileRequestReceipt> {
    const business = await this.repo.business(slug);
    if (!business) throw notFound();
    if (input.type === 'public_source_opt_out' && business.claimState === 'claimed') {
      throw profileHasOwner();
    }
    const ipHash = this.crypto.hash('ip', ip);
    if ((await this.repo.countFrom(ipHash, new Date(Date.now() - 3_600_000))) >= MAX_PER_HOUR) {
      throw tooManyRequests();
    }
    const now = new Date();
    const row = await this.repo.transaction(async (tx) => {
      const created = await this.repo.insert(
        {
          businessId: business.id,
          requestType: input.type,
          requesterContactCiphertext: this.crypto.encrypt(input.contact),
          requesterContactHash: this.crypto.hash('contact', input.contact.toLowerCase()),
          requesterIpHash: ipHash,
          details: input.details,
          requestedAt: now,
          dueAt: addBusinessDays(now, DUE_BUSINESS_DAYS),
        },
        tx,
      );
      await this.audit.record(
        {
          actorUserId: null,
          actorType: 'system',
          action: 'privacy_request_received',
          targetType: 'privacy_request',
          targetId: created.id,
          after: { type: input.type, businessId: business.id },
        },
        tx,
      );
      return created;
    });
    return { id: row.id, dueAt: row.dueAt.toISOString() };
  }

  async queue(limit: number, cursor: string | undefined): Promise<PageResult<AdminProfileRequest>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.queue(limit, after);
    const page = toPage(rows, limit, (row) => ({ at: row.dueAt, id: row.id }));
    const items = await Promise.all(page.items.map((row) => this.toDto(row)));
    return new PageResult(items, page.page);
  }

  async resolve(
    actor: Actor,
    requestId: string,
    input: ReviewDecision,
  ): Promise<AdminProfileRequest> {
    const row = await this.repo.transaction(async (tx) => {
      const current = await this.repo.lock(requestId, tx);
      if (!current?.businessId) throw notFound();
      if (current.status === 'completed' || current.status === 'rejected') throw claimNotActive();
      const approved = input.decision === 'approve';
      if (approved && current.requestType === 'public_source_opt_out') {
        await this.optOut(current, tx);
      }
      const closed = await this.repo.close(
        current.id,
        {
          status: approved ? 'completed' : 'rejected',
          processedByUserId: actor.userId,
          resolutionNotes: input.reason,
        },
        tx,
      );
      await this.audit.record(
        {
          actorUserId: actor.userId,
          actorType: 'admin',
          action: `privacy_request_${closed.status}`,
          targetType: 'privacy_request',
          targetId: closed.id,
          before: { status: current.status },
          after: { status: closed.status },
          reason: input.reason,
        },
        tx,
      );
      return closed;
    });
    return this.toDto(row);
  }

  /** Despublica e guarda só o necessário para não reimportar. */
  private async optOut(request: PrivacyRow, tx: Parameters<PrivacyRepository['sources']>[1]) {
    const businessId = request.businessId;
    if (!businessId) return;
    const business = await this.repo.businessById(businessId, tx);
    if (!business) return;
    // O perfil pode ter sido reivindicado depois do pedido.
    if (business.claimState === 'claimed') throw profileHasOwner();
    await this.repo.cancelClaims(businessId, tx);
    await this.repo.unpublish(businessId, tx);
    const sources = await this.repo.sources(businessId, tx);
    await this.repo.suppress(
      sources.flatMap((source) =>
        source.sourceName
          ? [
              {
                sourceName: source.sourceName,
                externalRecordKeyHash: this.crypto.hash(
                  'record',
                  source.externalRecordKey ?? business.slug,
                ),
                contactHash: business.phoneE164
                  ? this.crypto.hash('contact', business.phoneE164)
                  : null,
                businessId,
                reason: 'public_source_opt_out',
                requestedAt: request.requestedAt,
              },
            ]
          : [],
      ),
      tx,
    );
  }

  private async toDto(row: PrivacyRow): Promise<AdminProfileRequest> {
    const business = row.businessId ? await this.repo.businessById(row.businessId) : undefined;
    if (
      !business ||
      (row.requestType !== 'correction' && row.requestType !== 'public_source_opt_out')
    ) {
      throw notFound();
    }
    return {
      id: row.id,
      type: row.requestType,
      status: row.status,
      businessName: business.name,
      businessSlug: business.slug,
      contact: row.requesterContactCiphertext
        ? this.crypto.decrypt(row.requesterContactCiphertext)
        : '',
      details: row.details,
      requestedAt: row.requestedAt.toISOString(),
      dueAt: row.dueAt.toISOString(),
    };
  }
}
