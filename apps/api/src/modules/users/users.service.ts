import { Inject, Injectable } from '@nestjs/common';
import type {
  ConsentEventResponse,
  ConsentStateResponse,
  MeResponse,
  RecordConsentRequest,
  UpdateUserProfileRequest,
  UserProfile,
} from '@bora-marca/contracts';

import { fieldInvalid, idempotencyKeyReused, notFound } from '../../common/errors.js';
import type { Actor } from '../authz/actor.js';
import { MediaAssetsRepository } from '../media/media-assets.repository.js';
import { MediaService } from '../media/media.service.js';
import { CustomerPhotos } from './customer-photos.js';
import { canViewUserProfile } from '../authz/policies.js';
import {
  type ConsentRow,
  toConsentEvent,
  UserConsentsRepository,
} from './user-consents.repository.js';
import { assertValidQuietHours } from './user-profile.rules.js';
import { toUserProfile, UserProfilesRepository } from './user-profiles.repository.js';

export interface RecordConsentOutcome {
  readonly event: ConsentEventResponse;
  /** `true` quando a mesma chave e conteúdo já tinham sido registrados (resposta 200 em vez de 201). */
  readonly replayed: boolean;
}

const sameConsent = (row: ConsentRow, userId: string, input: RecordConsentRequest) =>
  row.userId === userId &&
  row.consentType === input.consentType &&
  row.documentVersion === input.documentVersion &&
  row.event === input.event &&
  row.source === input.source;

/** Casos de uso de conta: regras e erros de domínio; persistência fica nos repositories (ADR 0014). */
@Injectable()
export class UsersService {
  constructor(
    @Inject(UserProfilesRepository) private readonly profiles: UserProfilesRepository,
    @Inject(UserConsentsRepository) private readonly consents: UserConsentsRepository,
    @Inject(CustomerPhotos) private readonly photos: CustomerPhotos,
    @Inject(MediaAssetsRepository) private readonly assets: MediaAssetsRepository,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}

  async me(actor: Actor): Promise<MeResponse> {
    const profile = await this.profiles.ensureForUser(actor.userId, actor.name);
    return {
      accountType: profile.accountType,
      user: {
        id: actor.userId,
        email: actor.email,
        emailVerified: actor.emailVerified,
        name: actor.name,
      },
      profile: await this.withPhoto(profile),
      capabilities: { customer: true, adminRoles: [...actor.adminRoles] },
    };
  }

  async updateProfile(actor: Actor, patch: UpdateUserProfileRequest): Promise<UserProfile> {
    const current = toUserProfile(await this.profiles.ensureForUser(actor.userId, actor.name));
    // O patch é parcial: a regra vale para o horário resultante, não só para os campos enviados.
    assertValidQuietHours(
      patch.quietHoursStartLocal ?? current.quietHoursStartLocal,
      patch.quietHoursEndLocal ?? current.quietHoursEndLocal,
    );
    const row = await this.profiles.update(actor.userId, patch);
    if (!row) throw notFound();
    return this.withPhoto(row);
  }

  /** Troca ou remove a própria foto; a anterior é apagada do armazenamento. */
  async setPhoto(actor: Actor, mediaId: string | null): Promise<UserProfile> {
    const current = await this.profiles.ensureForUser(actor.userId, actor.name);
    if (mediaId) {
      const asset = await this.assets.findById(mediaId);
      if (
        !asset ||
        asset.ownerUserId !== actor.userId ||
        asset.purpose !== 'customer_photo' ||
        asset.status !== 'ready'
      ) {
        throw fieldInvalid('mediaId', 'media_not_ready', 'Envie a foto e aguarde o processamento.');
      }
    }
    await this.profiles.setPhoto(actor.userId, mediaId);
    if (current.photoMediaId && current.photoMediaId !== mediaId) {
      await this.media.discard(current.photoMediaId);
    }
    const row = await this.profiles.findRow(actor.userId);
    if (!row) throw notFound();
    return this.withPhoto(row);
  }

  async profileOf(actor: Actor, userId: string): Promise<UserProfile> {
    // Sem permissão responde 404, como para usuário inexistente: não revela quem existe.
    if (!canViewUserProfile(actor, userId)) throw notFound();
    const row = await this.profiles.findRow(userId);
    if (!row) throw notFound();
    return this.withPhoto(row);
  }

  private async withPhoto(row: Parameters<typeof toUserProfile>[0]): Promise<UserProfile> {
    return toUserProfile(row, (await this.photos.urls([row.userId])).get(row.userId) ?? null);
  }

  async consentState(actor: Actor): Promise<ConsentStateResponse> {
    const rows = await this.consents.currentState(actor.userId);
    return { current: rows.map(toConsentEvent) };
  }

  /**
   * Idempotente por usuário + `Idempotency-Key`: mesma chave e conteúdo devolvem o evento original; mesma chave
   * com outro conteúdo é `409 idempotency_key_reused`.
   */
  async recordConsent(
    actor: Actor,
    idempotencyKey: string,
    input: RecordConsentRequest,
  ): Promise<RecordConsentOutcome> {
    const eventKey = `${actor.userId}:${idempotencyKey}`;
    const { row, inserted } = await this.consents.insertOrGetExisting(
      actor.userId,
      eventKey,
      input,
    );
    if (!inserted && !sameConsent(row, actor.userId, input)) throw idempotencyKeyReused();
    return { event: toConsentEvent(row), replayed: !inserted };
  }
}
