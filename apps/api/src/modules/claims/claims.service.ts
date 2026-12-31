import { Inject, Injectable } from '@nestjs/common';
import type { Claim, ManualEvidence, VerificationChannel } from '@bora-marca/contracts';

import { DeliveryError } from '../../common/delivery-error.js';
import { FieldCrypto } from '../../common/field-crypto.js';
import { notFound } from '../../common/errors.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { NotificationPipeline } from '../notifications/notification-pipeline.js';
import { contactChannels } from './claim-channels.js';
import { ClaimDecision } from './claim-decision.js';
import {
  alreadyClaimed,
  channelUnavailable,
  claimInProgress,
  claimNotActive,
  invalidCode,
  invalidEvidence,
  sendingUnavailable,
  tooManyCodes,
} from './claims.errors.js';
import { ACTIVE_STATUSES, type ClaimRow, ClaimsRepository } from './claims.repository.js';
import { EntitlementService } from '../plans/entitlement.service.js';
import { VERIFICATION_SENDER, type VerificationSender } from './verification.port.js';

const CODE_TTL_MS = 10 * 60_000;
const HOUR_MS = 3_600_000;
const STALE_MS = 24 * HOUR_MS;
/** FR-CLAIM-006. */
const LIMITS = { destination: 3, account: 5, device: 5, network: 10 };

const isActive = (claim: ClaimRow) => (ACTIVE_STATUSES as readonly string[]).includes(claim.status);

@Injectable()
export class ClaimsService {
  private readonly crypto: FieldCrypto;

  constructor(
    @Inject(ClaimsRepository) private readonly repo: ClaimsRepository,
    @Inject(ClaimDecision) private readonly decision: ClaimDecision,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
    @Inject(NotificationPipeline) private readonly notifications: NotificationPipeline,
    @Inject(VERIFICATION_SENDER) private readonly sender: VerificationSender,
    @Inject(APP_CONFIG) config: AppConfig,
    @Inject(EntitlementService) private readonly plans: EntitlementService,
  ) {
    this.crypto = new FieldCrypto(config.authSecret);
  }

  /** Repetir devolve a reivindicação em andamento da própria conta. */
  async start(actor: Actor, slug: string): Promise<Claim> {
    const claim = await this.repo.transaction(async (tx) => {
      const business = await this.repo.lockProfile(slug, tx);
      if (!business) throw notFound();
      if (business.claimState === 'claimed') throw alreadyClaimed();
      await this.repo.expireStale(business.id, new Date(Date.now() - STALE_MS), tx);
      const active = await this.repo.activeFor(business.id, tx);
      if (active) {
        if (active.claimantUserId !== actor.userId) throw claimInProgress();
        return active;
      }
      await this.plans.assertCanAddBusiness(actor.userId, tx);
      const created = await this.repo.insert(business.id, actor.userId, tx);
      await this.repo.setClaimState(business.id, 'pending', tx);
      await this.record(actor, 'claim_started', created, tx);
      return created;
    });
    return this.toDto(claim);
  }

  async get(actor: Actor, claimId: string): Promise<Claim> {
    return this.toDto(await this.own(actor, claimId));
  }

  async mine(actor: Actor): Promise<Claim[]> {
    const rows = await this.repo.mine(actor.userId);
    return Promise.all(rows.map((row) => this.toDto(row)));
  }

  async sendCode(
    actor: Actor,
    claimId: string,
    channel: VerificationChannel,
    ip: string,
    deviceId: string,
  ): Promise<Claim> {
    const code = this.crypto.newCode();
    const { claim, destination } = await this.repo.transaction(async (tx) => {
      const current = await this.lockOwn(actor, claimId, tx);
      if (current.status === 'pending_manual_review' || !isActive(current)) throw claimNotActive();
      const business = await this.repo.business(current.businessId, tx);
      const chosen = business && this.channelsOf(business).find((item) => item.channel === channel);
      if (!chosen) throw channelUnavailable();

      const destinationHash = this.crypto.hash('destination', chosen.destination);
      const ipHash = this.crypto.hash('ip', ip);
      const deviceHash = this.crypto.hash('device', deviceId);
      await this.repo.lockDestination(destinationHash, tx);
      const recent = await this.repo.recentCodes(
        { destinationHash, ipHash, deviceHash, userId: actor.userId },
        new Date(Date.now() - HOUR_MS),
        tx,
      );
      if (
        recent.destination >= LIMITS.destination ||
        recent.account >= LIMITS.account ||
        recent.device >= LIMITS.device ||
        recent.network >= LIMITS.network
      ) {
        throw tooManyCodes();
      }

      // Uma nova emissão invalida a anterior (FR-CLAIM-007).
      await this.repo.cancelPending(current.id, tx);
      await this.repo.insertVerification(
        {
          claimId: current.id,
          method: 'otp',
          channel,
          destinationMasked: chosen.destinationMasked,
          destinationHash,
          requesterIpHash: ipHash,
          requesterDeviceHash: deviceHash,
          otpHash: this.crypto.hash(`otp:${current.id}`, code),
          expiresAt: new Date(Date.now() + CODE_TTL_MS),
        },
        tx,
      );
      const updated = await this.repo.update(
        current,
        { status: 'pending_contact_verification' },
        tx,
      );
      return { claim: updated, destination: chosen.destination };
    });
    // Fora da transação: uma falha de entrega não desfaz o limite já contado.
    try {
      await this.sender.send({ channel, destination, code });
    } catch (error) {
      if (error instanceof DeliveryError) throw sendingUnavailable();
      throw error;
    }
    return this.toDto(claim);
  }

  async verifyCode(actor: Actor, claimId: string, code: string): Promise<Claim> {
    // A tentativa é contada mesmo quando falha, então o erro só é lançado depois do commit.
    const result = await this.repo.transaction(async (tx) => {
      const claim = await this.lockOwn(actor, claimId, tx);
      if (claim.status !== 'pending_contact_verification') throw claimNotActive();
      const pending = await this.repo.pendingVerification(claim.id, tx);
      if (!pending?.otpHash || !pending.expiresAt) return { ok: false as const };
      const now = new Date();
      if (pending.expiresAt <= now) {
        await this.repo.updateVerification(pending.id, { status: 'expired' }, tx);
        return { ok: false as const };
      }
      const attempts = pending.attemptCount + 1;
      const ok = this.crypto.matches(pending.otpHash, `otp:${claim.id}`, code);
      const exhausted = !ok && attempts >= pending.maxAttempts;
      await this.repo.updateVerification(
        pending.id,
        {
          attemptCount: attempts,
          lastAttemptAt: now,
          ...(ok ? { status: 'verified' as const, verifiedAt: now } : {}),
          ...(exhausted ? { status: 'failed' as const } : {}),
        },
        tx,
      );
      if (!ok) return { ok: false as const };
      return {
        ok: true as const,
        claim: await this.decision.approve(claim, { userId: actor.userId, type: 'user' }, tx),
      };
    });
    if (!result.ok) throw invalidCode();
    this.notifications.kick();
    return this.toDto(result.claim);
  }

  async submitEvidence(actor: Actor, claimId: string, input: ManualEvidence): Promise<Claim> {
    const claim = await this.repo.transaction(async (tx) => {
      const current = await this.lockOwn(actor, claimId, tx);
      if (current.status === 'pending_manual_review' || !isActive(current)) throw claimNotActive();
      const media = await this.repo.evidenceMedia(input.evidenceMediaId, tx);
      if (
        !media ||
        media.ownerUserId !== actor.userId ||
        media.purpose !== 'claim_evidence' ||
        (media.status !== 'ready' && media.status !== 'processing')
      ) {
        throw invalidEvidence();
      }
      await this.repo.cancelPending(current.id, tx);
      await this.repo.insertVerification(
        {
          claimId: current.id,
          method: 'manual_evidence',
          manualDocumentNumberCiphertext: this.crypto.encrypt(input.cnpj),
          manualDocumentNumberHash: this.crypto.hash('cnpj', input.cnpj),
          manualEvidenceMediaId: media.id,
          manualEvidenceNote: input.note,
        },
        tx,
      );
      const updated = await this.repo.update(current, { status: 'pending_manual_review' }, tx);
      await this.record(actor, 'claim_evidence_submitted', updated, tx);
      return updated;
    });
    return this.toDto(claim);
  }

  async cancel(actor: Actor, claimId: string): Promise<Claim> {
    const claim = await this.repo.transaction(async (tx) => {
      const current = await this.lockOwn(actor, claimId, tx);
      if (!isActive(current)) throw claimNotActive();
      await this.repo.cancelPending(current.id, tx);
      const updated = await this.repo.update(current, { status: 'cancelled' }, tx);
      await this.repo.setClaimState(current.businessId, 'unclaimed', tx);
      await this.record(actor, 'claim_cancelled', updated, tx);
      return updated;
    });
    return this.toDto(claim);
  }

  /** Um recurso por reivindicação rejeitada; volta para a fila sem reabrir código já usado. */
  async appeal(actor: Actor, claimId: string, reason: string): Promise<Claim> {
    const claim = await this.repo.transaction(async (tx) => {
      const current = await this.lockOwn(actor, claimId, tx);
      if (current.status !== 'rejected' || current.appealedAt) throw claimNotActive();
      const business = await this.repo.business(current.businessId, tx);
      if (!business || business.claimState === 'claimed') throw alreadyClaimed();
      if (await this.repo.activeFor(current.businessId, tx)) throw claimInProgress();
      const updated = await this.repo.update(
        current,
        { status: 'pending_manual_review', appealReason: reason, appealedAt: new Date() },
        tx,
      );
      await this.repo.setClaimState(current.businessId, 'pending', tx);
      await this.record(actor, 'claim_appealed', updated, tx);
      return updated;
    });
    return this.toDto(claim);
  }

  private channelsOf(business: Parameters<typeof contactChannels>[0]) {
    return contactChannels(business).filter((item) => this.sender.supports(item.channel));
  }

  private async own(actor: Actor, claimId: string): Promise<ClaimRow> {
    const claim = await this.repo.find(claimId);
    if (!claim || claim.claimantUserId !== actor.userId) throw notFound();
    return claim;
  }

  private async lockOwn(actor: Actor, claimId: string, tx: DbOrTx): Promise<ClaimRow> {
    const claim = await this.repo.lock(claimId, tx);
    if (!claim || claim.claimantUserId !== actor.userId) throw notFound();
    return claim;
  }

  private async toDto(claim: ClaimRow): Promise<Claim> {
    const business = await this.repo.business(claim.businessId);
    if (!business) throw notFound();
    const pending = isActive(claim) ? await this.repo.pendingVerification(claim.id) : undefined;
    const live =
      pending?.channel && pending.expiresAt && pending.expiresAt > new Date() ? pending : null;
    return {
      id: claim.id,
      businessName: business.name,
      businessSlug: business.slug,
      status: claim.status,
      channels: isActive(claim)
        ? this.channelsOf(business).map(({ channel, destinationMasked }) => ({
            channel,
            destinationMasked,
          }))
        : [],
      pendingCode:
        live?.channel && live.expiresAt && live.destinationMasked
          ? {
              channel: live.channel,
              destinationMasked: live.destinationMasked,
              expiresAt: live.expiresAt.toISOString(),
              attemptsLeft: live.maxAttempts - live.attemptCount,
            }
          : null,
      decisionReason: claim.decisionReason,
      canAppeal: claim.status === 'rejected' && !claim.appealedAt,
      createdAt: claim.createdAt.toISOString(),
    };
  }

  private record(actor: Actor, action: string, claim: ClaimRow, tx: DbOrTx): Promise<void> {
    return this.audit.record(
      {
        actorUserId: actor.userId,
        actorType: 'user',
        action,
        targetType: 'business_claim',
        targetId: claim.id,
        after: { status: claim.status, businessId: claim.businessId },
      },
      tx,
    );
  }
}
