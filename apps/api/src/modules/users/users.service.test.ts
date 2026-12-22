import type { MediaAssetsRepository } from '../media/media-assets.repository.js';
import type { MediaService } from '../media/media.service.js';
import type { CustomerPhotos } from './customer-photos.js';
import type { RecordConsentRequest } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import type { Actor } from '../authz/actor.js';
import type { ConsentRow, UserConsentsRepository } from './user-consents.repository.js';
import type { UserProfilesRepository } from './user-profiles.repository.js';
import { UsersService } from './users.service.js';

const actor: Actor = {
  userId: 'user_1',
  email: 'a@example.test',
  emailVerified: true,
  name: 'Ana',
  sessionId: 's',
  sessionCreatedAt: new Date(),
  adminRoles: [],
};
const input: RecordConsentRequest = {
  consentType: 'privacy_policy',
  documentVersion: '2026-12',
  event: 'granted',
  source: 'web',
};
const row = (overrides: Partial<ConsentRow> = {}): ConsentRow =>
  ({
    id: '7f1f2b0a-1111-4222-8333-944455556666',
    userId: actor.userId,
    eventKey: 'user_1:k',
    occurredAt: new Date('2026-12-15T12:00:00Z'),
    ...input,
    ...overrides,
  }) as ConsentRow;

function service(result: { row: ConsentRow; inserted: boolean }) {
  const consents = { insertOrGetExisting: () => Promise.resolve(result) };
  return new UsersService(
    {} as UserProfilesRepository,
    consents as unknown as UserConsentsRepository,
    // O consentimento não toca em foto nem mídia.
    ...([{}, {}, {}] as unknown as [CustomerPhotos, MediaAssetsRepository, MediaService]),
  );
}

describe('UsersService.recordConsent', () => {
  it('evento novo não é replay', async () => {
    const out = await service({ row: row(), inserted: true }).recordConsent(actor, 'k', input);
    expect(out.replayed).toBe(false);
  });

  it('mesma chave e conteúdo é replay do evento original', async () => {
    const out = await service({ row: row(), inserted: false }).recordConsent(actor, 'k', input);
    expect(out).toMatchObject({ replayed: true, event: { consentType: 'privacy_policy' } });
  });

  it('mesma chave com outro conteúdo lança idempotency_key_reused', async () => {
    await expect(
      service({ row: row({ event: 'revoked' }), inserted: false }).recordConsent(actor, 'k', input),
    ).rejects.toMatchObject({ code: 'idempotency_key_reused' });
  });
});
