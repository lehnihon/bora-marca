import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  auditLogs,
  businesses,
  businessClaims,
  businessMembers,
  businessSources,
  cities,
  claimVerifications,
  outboxEvents,
  privacyRequests,
  publicDataSuppressions,
} from '../src/database/schema/index.js';
import { PublicDataSuppressionGuard } from '../src/modules/privacy/public-data-suppression.guard.js';
import { VERIFICATION_SENDER } from '../src/modules/claims/verification.port.js';
import type { MemoryVerificationSender } from '../src/modules/claims/verification-senders.js';
import {
  grantRoleDirect,
  signUpVerified,
  startTestApp,
  type TestApp,
  uniqueIp,
} from './helpers.js';

interface Claim {
  id: string;
  status: string;
  channels: { channel: string; destinationMasked: string }[];
  pendingCode: { attemptsLeft: number } | null;
  canAppeal: boolean;
}

let t: TestApp;
let sender: MemoryVerificationSender;
let cityId: string;
let moderator: Awaited<ReturnType<typeof signUpVerified>>;
const signUpProfessional = () => signUpVerified(t, { accountType: 'professional' });

beforeAll(async () => {
  t = await startTestApp();
  sender = t.app.get<MemoryVerificationSender>(VERIFICATION_SENDER);
  // Cidade própria: os perfis daqui não entram nas buscas dos outros testes.
  const [city] = await t.db
    .insert(cities)
    .values({ name: 'Cidade das Reivindicações', slug: `claims-${randomUUID()}`, status: 'active' })
    .returning({ id: cities.id });
  if (!city) throw new Error('city not created');
  cityId = city.id;
  moderator = await signUpVerified(t);
  await grantRoleDirect(t, moderator.userId, 'moderator');
});
afterAll(async () => {
  await t.close();
});

async function profile(patch: Partial<typeof businesses.$inferInsert> = {}) {
  const slug = `perfil-${randomUUID()}`;
  const phoneE164 = `+55199${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
  const [row] = await t.db
    .insert(businesses)
    .values({
      cityId,
      slug,
      name: 'Perfil a Reivindicar',
      moderationStatus: 'approved',
      phoneE164,
      email: 'contato@empresa.test',
      ...patch,
    })
    .returning();
  if (!row) throw new Error('business not created');
  return row;
}

const claimOf = (res: request.Response) => (res.body as { data: Claim }).data;
const lastCode = () => {
  const message = sender.sent.at(-1);
  if (!message) throw new Error('no code sent');
  return message.code;
};
const wrongCode = () => (lastCode() === '000000' ? '111111' : '000000');

describe('reivindicação por código', () => {
  it('confirma o código, cria o responsável e não guarda o código em lugar nenhum', async () => {
    const business = await profile();
    const claimant = await signUpProfessional();
    const started = await claimant.agent.post(`/api/v1/profiles/${business.slug}/claims`);
    expect(started.status).toBe(201);
    const { id, channels } = claimOf(started);
    expect(channels.map((item) => item.channel)).toEqual(['whatsapp', 'corporate_email']);
    expect(JSON.stringify(started.body)).not.toContain(business.phoneE164);

    const other = await signUpProfessional();
    expect((await other.agent.post(`/api/v1/profiles/${business.slug}/claims`)).status).toBe(409);
    expect((await other.agent.get(`/api/v1/claims/${id}`)).status).toBe(404);

    const sent = await claimant.agent
      .post(`/api/v1/claims/${id}/codes`)
      .send({ channel: 'whatsapp' });
    expect(sent.status).toBe(200);
    const code = lastCode();
    expect(JSON.stringify(sent.body)).not.toContain(code);
    const [stored] = await t.db
      .select()
      .from(claimVerifications)
      .where(eq(claimVerifications.claimId, id));
    expect(JSON.stringify(stored)).not.toContain(code);

    const bad = await claimant.agent
      .post(`/api/v1/claims/${id}/verify`)
      .send({ code: wrongCode() });
    expect(bad.status).toBe(422);

    const ok = await claimant.agent.post(`/api/v1/claims/${id}/verify`).send({ code });
    expect(ok.status).toBe(200);
    expect(claimOf(ok).status).toBe('approved');
    const [member] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, business.id));
    expect(member).toMatchObject({ userId: claimant.userId, role: 'owner', status: 'active' });
    const [after] = await t.db.select().from(businesses).where(eq(businesses.id, business.id));
    expect(after?.claimState).toBe('claimed');
    expect((await claimant.agent.post(`/api/v1/claims/${id}/verify`).send({ code })).status).toBe(
      409,
    );
    expect((await other.agent.post(`/api/v1/profiles/${business.slug}/claims`)).status).toBe(409);
    expect(t.logger.lines.join('\n')).not.toContain(code);
  });

  it('esgota em 5 tentativas, o código novo invalida o anterior e há limite por hora', async () => {
    const business = await profile();
    const claimant = await signUpProfessional();
    const { id } = claimOf(await claimant.agent.post(`/api/v1/profiles/${business.slug}/claims`));
    const send = () =>
      claimant.agent.post(`/api/v1/claims/${id}/codes`).send({ channel: 'whatsapp' });
    const verify = (code: string) =>
      claimant.agent.post(`/api/v1/claims/${id}/verify`).send({ code });

    await send();
    const first = lastCode();
    await send();
    const second = lastCode();
    if (first !== second) expect((await verify(first)).status).toBe(422);
    for (let attempt = 0; attempt < 5; attempt += 1) await verify(wrongCode());
    expect((await verify(second)).status).toBe(422);

    await send();
    const limited = await send();
    expect(limited.status).toBe(429);
  });

  it('o mesmo aparelho não multiplica o limite trocando de conta', async () => {
    const device = `bm_device=${randomUUID()}`;
    const send = async () => {
      const business = await profile();
      const account = await signUpProfessional();
      const { id } = claimOf(await account.agent.post(`/api/v1/profiles/${business.slug}/claims`));
      return account.agent
        .post(`/api/v1/claims/${id}/codes`)
        .set('Cookie', device)
        .set('X-Forwarded-For', uniqueIp())
        .send({ channel: 'whatsapp' });
    };
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt += 1) statuses.push((await send()).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  /** Pede um código para um perfil novo, com a conta, o aparelho e a rede escolhidos. */
  async function requestCode(
    account: Awaited<ReturnType<typeof signUpVerified>>,
    device: string,
    ip: string,
  ) {
    const business = await profile();
    // O plano gratuito admite uma reivindicação por vez: a anterior sai antes da próxima.
    await t.db
      .update(businessClaims)
      .set({ status: 'expired' })
      .where(eq(businessClaims.claimantUserId, account.userId));
    const { id } = claimOf(await account.agent.post(`/api/v1/profiles/${business.slug}/claims`));
    const res = await account.agent
      .post(`/api/v1/claims/${id}/codes`)
      .set('Cookie', `bm_device=${device}`)
      .set('X-Forwarded-For', ip)
      .send({ channel: 'whatsapp' });
    return res.status;
  }

  it('a mesma conta não passa de 5 por hora, mesmo trocando aparelho e rede', async () => {
    const account = await signUpProfessional();
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      statuses.push(await requestCode(account, randomUUID(), uniqueIp()));
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  it('a mesma rede não passa de 10 por hora, mesmo com contas e aparelhos diferentes', async () => {
    const ip = uniqueIp();
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      statuses.push(await requestCode(await signUpProfessional(), randomUUID(), ip));
    }
    expect(statuses).toEqual([...Array.from({ length: 10 }, () => 200), 429]);
  });

  it('código vencido não vale e canal indisponível é recusado', async () => {
    const business = await profile({ email: 'negocio@gmail.com' });
    const claimant = await signUpProfessional();
    const { id } = claimOf(await claimant.agent.post(`/api/v1/profiles/${business.slug}/claims`));
    const denied = await claimant.agent
      .post(`/api/v1/claims/${id}/codes`)
      .send({ channel: 'corporate_email' });
    expect(denied.status).toBe(422);

    await claimant.agent.post(`/api/v1/claims/${id}/codes`).send({ channel: 'whatsapp' });
    await t.db
      .update(claimVerifications)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(claimVerifications.claimId, id));
    const late = await claimant.agent
      .post(`/api/v1/claims/${id}/verify`)
      .send({ code: lastCode() });
    expect(late.status).toBe(422);
  });
});

describe('revisão manual', () => {
  const cnpj = '11222333000181';

  async function underReview() {
    const business = await profile({ phoneE164: null, email: null });
    const claimant = await signUpProfessional();
    const { id } = claimOf(await claimant.agent.post(`/api/v1/profiles/${business.slug}/claims`));
    const upload = await claimant.agent.post('/api/v1/media/uploads').send({
      purpose: 'claim_evidence',
      contextId: id,
      contentType: 'application/pdf',
      byteSize: 20,
    });
    expect(upload.status).toBe(201);
    const { media, upload: target } = (
      upload.body as {
        data: { media: { id: string }; upload: { url: string; headers: Record<string, string> } };
      }
    ).data;
    await request(t.app.getHttpServer())
      .put(new URL(target.url).pathname)
      .set(target.headers)
      .send(Buffer.from('%PDF-1.4 comprovante'));
    await claimant.agent.post(`/api/v1/media/${media.id}/complete`);
    const sent = await claimant.agent
      .post(`/api/v1/claims/${id}/evidence`)
      .send({ cnpj, note: 'Contrato social em anexo.', evidenceMediaId: media.id });
    expect(sent.status).toBe(200);
    expect(claimOf(sent).status).toBe('pending_manual_review');
    return { business, claimant, id, mediaId: media.id };
  }

  it('CNPJ fica cifrado e só a revisão decide, com motivo e auditoria', async () => {
    const { business, claimant, id } = await underReview();
    const [stored] = await t.db
      .select()
      .from(claimVerifications)
      .where(eq(claimVerifications.claimId, id));
    expect(JSON.stringify(stored)).not.toContain(cnpj);
    expect((await claimant.agent.get('/api/v1/admin/claims')).status).toBe(403);

    const queue = await moderator.agent.get('/api/v1/admin/claims?limit=50');
    expect(queue.status).toBe(200);
    expect(JSON.stringify(queue.body)).not.toContain(cnpj);
    const detail = await moderator.agent.get(`/api/v1/admin/claims/${id}`);
    expect(detail.body).toMatchObject({ data: { evidence: { cnpj } } });

    const decide = (decision: string) =>
      moderator.agent
        .post(`/api/v1/admin/claims/${id}/decision`)
        .send({ decision, reason: 'Comprovante conferido.' });
    expect((await decide('reject')).status).toBe(200);
    expect((await decide('approve')).status).toBe(409);

    const appeal = await claimant.agent
      .post(`/api/v1/claims/${id}/appeal`)
      .send({ reason: 'Enviei o contrato social atualizado.' });
    expect(claimOf(appeal).status).toBe('pending_manual_review');
    expect((await decide('approve')).status).toBe(200);
    const [after] = await t.db.select().from(businesses).where(eq(businesses.id, business.id));
    expect(after?.claimState).toBe('claimed');
    // O selo de cadastro verificado nasce só da reivindicação aprovada.
    const profile = await claimant.agent.get(`/api/v1/profiles/${business.slug}/details`);
    expect(profile.body).toMatchObject({ data: { verified: true, professional: false } });
    const actions = await t.db
      .select({ action: auditLogs.action })
      .from(auditLogs)
      .where(eq(auditLogs.targetId, id));
    expect(actions.map((item) => item.action)).toEqual(
      expect.arrayContaining(['claim_rejected', 'claim_appealed', 'claim_approved']),
    );
  });

  it('a revisão lê a evidência por URL curta e cada acesso fica na auditoria', async () => {
    const { claimant, mediaId } = await underReview();
    const stranger = await signUpProfessional();
    expect((await stranger.agent.get(`/api/v1/media/${mediaId}`)).status).toBe(404);
    expect((await claimant.agent.get(`/api/v1/media/${mediaId}`)).status).toBe(200);
    const viewed = (
      await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, mediaId))
    ).filter((item) => item.action === 'claim_evidence_viewed');
    // O dono do envio não gera rastro; a revisão gera um por acesso.
    expect(viewed).toHaveLength(0);
    expect((await moderator.agent.get(`/api/v1/media/${mediaId}`)).status).toBe(200);
    expect((await moderator.agent.get(`/api/v1/media/${mediaId}`)).status).toBe(200);
    const after = (
      await t.db.select().from(auditLogs).where(eq(auditLogs.targetId, mediaId))
    ).filter((item) => item.action === 'claim_evidence_viewed');
    expect(after).toHaveLength(2);
    expect(JSON.stringify(after)).not.toMatch(/https?:|signature|token/i);
  });

  it('duas aprovações ao mesmo tempo criam um único responsável e um único evento', async () => {
    const { business, id } = await underReview();
    const other = await signUpProfessional();
    await grantRoleDirect(t, other.userId, 'admin');
    const approve = (reviewer: typeof moderator) =>
      reviewer.agent
        .post(`/api/v1/admin/claims/${id}/decision`)
        .send({ decision: 'approve', reason: 'Comprovante conferido.' });
    const results = await Promise.all([approve(moderator), approve(other)]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);

    const members = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, business.id));
    expect(members).toHaveLength(1);
    const events = await t.db.select().from(outboxEvents).where(eq(outboxEvents.aggregateId, id));
    expect(events).toHaveLength(1);
    const approvals = await t.db
      .select()
      .from(auditLogs)
      .where(and(eq(auditLogs.targetId, id), eq(auditLogs.action, 'claim_approved')));
    expect(approvals).toHaveLength(1);
  });

  it('duas contas reivindicando juntas: só uma fica em andamento', async () => {
    const business = await profile();
    const [first, second] = [await signUpProfessional(), await signUpProfessional()];
    const results = await Promise.all(
      [first, second].map((account) =>
        account.agent.post(`/api/v1/profiles/${business.slug}/claims`),
      ),
    );
    expect(results.filter((res) => res.status === 409)).toHaveLength(1);
    const claims = await t.db
      .select()
      .from(businessClaims)
      .where(eq(businessClaims.businessId, business.id));
    expect(claims).toHaveLength(1);
  });

  it('o revisor não decide a própria reivindicação', async () => {
    const business = await profile();
    // Papel administrativo numa conta de profissional, para poder reivindicar.
    const reviewer = await signUpProfessional();
    await grantRoleDirect(t, reviewer.userId, 'moderator');
    const { id } = claimOf(await reviewer.agent.post(`/api/v1/profiles/${business.slug}/claims`));
    const res = await reviewer.agent
      .post(`/api/v1/admin/claims/${id}/decision`)
      .send({ decision: 'approve', reason: 'Tentativa indevida.' });
    expect(res.status).toBe(409);
  });
});

describe('correção e remoção sem conta', () => {
  const open = (slug: string, body: Record<string, unknown>) =>
    request(t.app.getHttpServer())
      .post(`/api/v1/profiles/${slug}/requests`)
      .set('X-Forwarded-For', uniqueIp())
      .send(body);
  const body = {
    type: 'public_source_opt_out',
    contact: 'pessoa@exemplo.test',
    details: 'Não quero este perfil publicado.',
  };

  it('remove o perfil, guarda só o resumo para não reimportar e encerra a reivindicação', async () => {
    const business = await profile();
    await t.db.insert(businessSources).values({
      businessId: business.id,
      sourceKind: 'public_source',
      sourceName: `fonte-${business.slug}`,
      externalRecordKey: 'registro-1',
      collectedAt: new Date(),
      purpose: 'teste',
      lawfulBasis: 'teste',
    });
    const claimant = await signUpProfessional();
    const { id } = claimOf(await claimant.agent.post(`/api/v1/profiles/${business.slug}/claims`));
    await t.db
      .update(businesses)
      .set({ claimState: 'pending' })
      .where(eq(businesses.id, business.id));

    const receipt = await open(business.slug, body);
    expect(receipt.status).toBe(201);
    const requestId = (receipt.body as { data: { id: string } }).data.id;
    const [stored] = await t.db
      .select()
      .from(privacyRequests)
      .where(eq(privacyRequests.id, requestId));
    expect(JSON.stringify(stored)).not.toContain(body.contact);

    const done = await moderator.agent
      .post(`/api/v1/admin/profile-requests/${requestId}/decision`)
      .send({ decision: 'approve', reason: 'Pedido do titular.' });
    expect(done.status).toBe(200);
    const [after] = await t.db.select().from(businesses).where(eq(businesses.id, business.id));
    expect(after?.publicSourceOptOutAt).not.toBeNull();
    const [claim] = await t.db.select().from(businessClaims).where(eq(businessClaims.id, id));
    expect(claim?.status).toBe('cancelled');
    const [suppression] = await t.db
      .select()
      .from(publicDataSuppressions)
      .where(
        and(
          eq(publicDataSuppressions.businessId, business.id),
          eq(publicDataSuppressions.sourceName, `fonte-${business.slug}`),
        ),
      );
    expect(JSON.stringify(suppression)).not.toContain('registro-1');
    expect((await claimant.agent.post(`/api/v1/profiles/${business.slug}/claims`)).status).toBe(
      404,
    );
    expect((await open(business.slug, body)).status).toBe(404);

    // Reimportar ou republicar o mesmo registro é barrado pela consulta obrigatória, só pelo hash.
    const guard = t.app.get(PublicDataSuppressionGuard);
    const source = `fonte-${business.slug}`;
    await expect(guard.assertNotSuppressed(source, 'registro-1')).rejects.toMatchObject({
      code: 'conflict',
    });
    expect(await guard.isSuppressed(source, 'registro-2')).toBe(false);
    expect(await guard.isSuppressed('outra-fonte', 'registro-1')).toBe(false);
  });

  it('perfil com responsável não é removido por pedido anônimo, mas aceita correção', async () => {
    const business = await profile({ claimState: 'claimed' });
    expect((await open(business.slug, body)).status).toBe(409);
    expect((await open(business.slug, { ...body, type: 'correction' })).status).toBe(201);
  });
});
