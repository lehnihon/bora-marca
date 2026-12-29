import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

import {
  businesses,
  businessServiceAreas,
  neighborhoods,
  businessMembers,
  categories,
  creditConsumptions,
  promotionPosts,
  items,
  subscriptions,
  catalogMedia,
  mediaAssets,
  mediaVariants,
} from '../src/database/schema/index.js';
import { seedDirectory } from '../src/database/seed-directory.js';
import { PromotionExpirySweep } from '../src/modules/promotions/promotion-expiry.sweep.js';
import { createTestDatabase } from './global-setup.js';
import {
  type Agent,
  fundCredits,
  grantRoleDirect,
  signUpVerified,
  startTestApp,
  type TestApp,
} from './helpers.js';

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let t: TestApp;
let owner: Agent;
let ownerId: string;
let moderator: Agent;
let stranger: Agent;
let businessId: string;

const base = '/api/v1';
const offer = (title: string, patch: Record<string, unknown> = {}) => ({
  kind: 'custom',
  categorySlug: 'eletrica',
  title,
  description: 'Instalação de tomadas com desconto neste mês.',
  offerTerms: null,
  durationDays: 7,
  ...patch,
});
const publish = (body: object, key: string = randomUUID(), agent: Agent = owner) =>
  agent.post(`${base}/businesses/${businessId}/promotions`).set('idempotency-key', key).send(body);
const home = async () =>
  (
    (await request(t.app.getHttpServer()).get(`${base}/cities/socorro/promotions`)).body as {
      data: { id: string; title: string }[];
    }
  ).data;
const id = (res: { body: unknown }) => (res.body as { data: { id: string } }).data.id;
const credits = async () =>
  (
    (await owner.get(`${base}/me/credits`)).body as {
      data: { balance: number };
    }
  ).data.balance;

beforeAll(async () => {
  database = await createTestDatabase(inject('adminDatabaseUrl'));
  t = await startTestApp({ DATABASE_URL: database.url }, { sweeps: [] });
  const first = await signUpVerified(t);
  owner = first.agent;
  ownerId = first.userId;
  const staff = await signUpVerified(t);
  moderator = staff.agent;
  await grantRoleDirect(t, staff.userId, 'moderator');
  stranger = (await signUpVerified(t)).agent;
  await seedDirectory(t.db, (await signUpVerified(t)).userId);
  const [business] = await t.db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, 'eletrica-exemplo-central'));
  if (!business) throw new Error('seed missing');
  businessId = business.id;
  await t.db.delete(businessMembers).where(eq(businessMembers.businessId, businessId));
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: ownerId, role: 'owner', status: 'active' });
});

afterAll(async () => {
  await t.close();
  await database.drop();
});

describe('promoções profissionais', () => {
  it('publica na hora, gasta 1 crédito, aparece na home e o retry não cobra de novo', async () => {
    expect(await credits()).toBe(1);
    const key = randomUUID();
    const created = await publish(offer('Tomadas em dobro'), key);
    expect(created.status).toBe(201);
    expect((await publish(offer('Tomadas em dobro'), key)).status).toBe(201);
    expect(await credits()).toBe(0);
    const used = await t.db
      .select()
      .from(creditConsumptions)
      .where(eq(creditConsumptions.userId, ownerId));
    expect(used).toHaveLength(1);

    expect((await home()).map((item) => item.title)).toContain('Tomadas em dobro');
    const card = await request(t.app.getHttpServer()).get(`${base}/promotions/${id(created)}`);
    expect(card.status).toBe(200);
    expect(Object.keys((card.body as { data: object }).data).sort()).toEqual([
      'businessName',
      'businessSlug',
      'categoryName',
      'cityName',
      'description',
      'endsAt',
      'id',
      'imageUrl',
      'logoUrl',
      'offerTerms',
      'title',
    ]);

    const blocked = await publish(offer('Sem crédito'));
    expect(blocked.status).toBe(409);
    expect((blocked.body as { error: { code: string } }).error.code).toBe('insufficient_credits');
    expect((await home()).map((item) => item.title)).not.toContain('Sem crédito');
  });

  it('rejeita contato e cupom, categoria inexistente e quem não administra o negócio', async () => {
    await fundCredits(t, ownerId);
    for (const description of [
      'Chame no https://exemplo.com.br agora mesmo.',
      'Fale comigo pelo 19 99999-0000 hoje.',
      'Use o cupom BORA10 e ganhe desconto.',
    ]) {
      expect((await publish(offer('Oferta', { description }))).status).toBe(422);
    }
    expect((await publish(offer('Oferta', { categorySlug: 'nao-existe' }))).status).toBe(422);
    expect((await publish(offer('Oferta'), randomUUID(), stranger)).status).toBe(404);
    expect((await publish(offer('Oferta', { durationDays: 31 }))).status).toBe(422);
  });

  it('só 5 no ar por negócio, mesmo com publicações simultâneas, e falhar não gasta crédito', async () => {
    const before = await credits();
    const results = await Promise.all(
      Array.from({ length: 6 }, (_, index) => publish(offer(`Limite ${String(index)}`))),
    );
    const statuses = results.map((res) => res.status).sort();
    // Já havia 1 no ar do primeiro teste: cabem mais 4.
    expect(statuses.filter((status) => status === 201)).toHaveLength(4);
    expect(statuses.filter((status) => status === 409)).toHaveLength(2);
    const [{ length }] = [
      await t.db.select().from(creditConsumptions).where(eq(creditConsumptions.userId, ownerId)),
    ];
    expect(length).toBe(5);
    expect(await credits()).toBeLessThanOrEqual(before);
  });

  it('o bairro filtra por área atendida; sem área declarada o negócio continua aparecendo', async () => {
    const [business] = await t.db.select().from(businesses).where(eq(businesses.id, businessId));
    if (!business) throw new Error('business missing');
    for (const [slug, latitude] of [
      ['perto', -22.59],
      ['longe', -23.5],
    ] as const) {
      await t.db.insert(neighborhoods).values({
        cityId: business.cityId,
        name: slug,
        slug,
        source: 'seed',
        centroidLatitude: latitude,
        centroidLongitude: -46.53,
      });
    }
    const near = async (neighborhood: string) =>
      request(t.app.getHttpServer()).get(
        `${base}/cities/socorro/promotions?neighborhood=${neighborhood}`,
      );
    const titles = async (neighborhood: string) =>
      ((await near(neighborhood)).body as { data: { title: string }[] }).data.map(
        (item) => item.title,
      );

    await t.db.delete(businessServiceAreas).where(eq(businessServiceAreas.businessId, businessId));
    expect(await titles('longe')).toContain('Tomadas em dobro');
    await t.db.insert(businessServiceAreas).values({
      businessId,
      areaKind: 'radius',
      centerLatitude: -22.59,
      centerLongitude: -46.53,
      radiusM: 5000,
    });
    expect(await titles('perto')).toContain('Tomadas em dobro');
    expect(await titles('longe')).not.toContain('Tomadas em dobro');
    expect((await near('nao-existe')).status).toBe(404);
    await t.db.delete(businessServiceAreas).where(eq(businessServiceAreas.businessId, businessId));
  });

  it('pausar, retomar e encerrar não devolvem crédito; a validade tira da home sem esperar a tarefa', async () => {
    const [shown] = await home();
    if (!shown) throw new Error('home is empty');
    const act = (action: string) =>
      owner
        .post(`${base}/businesses/${businessId}/promotions/${shown.id}/transitions`)
        .send({ action });
    await act('pause').expect(200);
    expect((await home()).map((item) => item.id)).not.toContain(shown.id);
    // Com 4 no ar, ainda há espaço para retomar.
    await act('resume').expect(200);
    expect((await home()).map((item) => item.id)).toContain(shown.id);

    await t.db
      .update(promotionPosts)
      .set({ endsAt: new Date(Date.now() - 1000), startsAt: new Date(Date.now() - 86_400_000) })
      .where(eq(promotionPosts.id, shown.id));
    expect((await home()).map((item) => item.id)).not.toContain(shown.id);
    await t.app.get(PromotionExpirySweep).run(new Date());
    const [row] = await t.db.select().from(promotionPosts).where(eq(promotionPosts.id, shown.id));
    expect(row?.status).toBe('expired');
    await act('end').expect(409);
    const used = await t.db
      .select()
      .from(creditConsumptions)
      .where(eq(creditConsumptions.userId, ownerId));
    expect(used.length).toBeGreaterThanOrEqual(5);
  });

  it('negócio fora do ar e perfil gratuito ou pago aparecem igual', async () => {
    const before = (await home()).length;
    expect(before).toBeGreaterThan(0);
    // Plano pago não muda a presença na home.
    const [plan] = await t.db.query.plans.findMany({
      where: (p, { eq: is }) => is(p.code, 'professional_plus'),
    });
    if (!plan) throw new Error('plan missing');
    await t.db.insert(subscriptions).values({
      userId: ownerId,
      planId: plan.id,
      audience: plan.audience,
      businessId,
      status: 'comped',
      source: 'manual_grant',
      startsAt: new Date(),
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 86_400_000),
    });
    expect((await home()).length).toBe(before);

    await t.db
      .update(businesses)
      .set({ moderationStatus: 'suspended' })
      .where(eq(businesses.id, businessId));
    expect(await home()).toHaveLength(0);
    await t.db
      .update(businesses)
      .set({ claimState: 'unclaimed' })
      .where(eq(businesses.id, businessId));
    await t.db
      .update(businesses)
      .set({ moderationStatus: 'approved' })
      .where(eq(businesses.id, businessId));
    expect(await home()).toHaveLength(0);
    await t.db
      .update(businesses)
      .set({ claimState: 'claimed' })
      .where(eq(businesses.id, businessId));
    expect((await home()).length).toBe(before);
  });

  it('denúncia: uma por pessoa, só a moderação decide e a pausa dela o negócio não desfaz', async () => {
    const [shown, other] = await home();
    if (!shown || !other) throw new Error('need two promotions');
    const url = `${base}/promotions/${shown.id}/reports`;
    expect((await request(t.app.getHttpServer()).post(url).send({})).status).toBe(401);
    const body = { reason: 'misleading_offer', details: 'Oferta que não existe.' };
    await stranger.post(url).send(body).expect(200);
    expect((await stranger.post(url).send(body)).status).toBe(409);
    expect((await stranger.get(`${base}/admin/promotion-reports`)).status).toBe(403);

    const [queued] = (
      (await moderator.get(`${base}/admin/promotion-reports`)).body as { data: { id: string }[] }
    ).data;
    if (!queued) throw new Error('empty queue');
    const decide = (reportId: string, decision: string) =>
      moderator
        .post(`${base}/admin/promotion-reports/${reportId}/decision`)
        .send({ decision, reason: 'Conferido pela moderação.' });
    await decide(queued.id, 'pause').expect(200);
    expect((await home()).map((item) => item.id)).not.toContain(shown.id);
    const resume = await owner
      .post(`${base}/businesses/${businessId}/promotions/${shown.id}/transitions`)
      .send({ action: 'resume' });
    expect(resume.status).toBe(409);
    expect((await decide(queued.id, 'remove')).status).toBe(409);

    await stranger.post(`${base}/promotions/${other.id}/reports`).send(body).expect(200);
    const [next] = (
      (await moderator.get(`${base}/admin/promotion-reports`)).body as { data: { id: string }[] }
    ).data;
    await decide(next?.id ?? '', 'remove').expect(200);
    const [removed] = await t.db
      .select()
      .from(promotionPosts)
      .where(and(eq(promotionPosts.id, other.id)));
    expect(removed?.status).toBe('removed');
    expect((await home()).map((item) => item.id)).not.toContain(other.id);
  });

  it('promoção de item só aceita item publicado do próprio negócio', async () => {
    await t.db
      .update(promotionPosts)
      .set({ status: 'ended' })
      .where(eq(promotionPosts.businessId, businessId));
    const [category] = await t.db
      .select()
      .from(categories)
      .where(eq(categories.kind, 'item'))
      .limit(1);
    if (!category) throw new Error('category missing');
    const common = {
      businessId,
      categoryId: category.id,
      description: 'Descrição do item.',
      priceType: 'on_request' as const,
    };
    const [service] = await t.db
      .insert(items)
      .values({
        ...common,
        name: 'Revisão elétrica',
        slug: 'revisao-eletrica',
        action: 'quote',
        fulfillmentMode: 'at_customer',
        status: 'published',
      })
      .returning();
    const [draft] = await t.db
      .insert(items)
      .values({
        ...common,
        name: 'Serviço em rascunho',
        slug: 'servico-rascunho',
        action: 'quote',
        fulfillmentMode: 'at_customer',
        status: 'draft',
      })
      .returning();
    const [product] = await t.db
      .insert(items)
      .values({
        ...common,
        name: 'Kit de tomadas',
        slug: 'kit-de-tomadas',
        action: 'order',
        status: 'published',
      })
      .returning();
    if (!service || !draft || !product) throw new Error('catalog seed failed');

    const onService = await publish({
      ...offer('Revisão com desconto'),
      kind: 'item',
      itemId: service.id,
    });
    expect(onService.status).toBe(201);
    const onProduct = await publish({
      ...offer('Kit com desconto'),
      kind: 'item',
      itemId: product.id,
    });
    expect(onProduct.status).toBe(201);
    const onDraft = await publish({ ...offer('Rascunho'), kind: 'item', itemId: draft.id });
    expect(onDraft.status).toBeGreaterThanOrEqual(400);
    expect((await home()).map((item) => item.title)).toEqual(
      expect.arrayContaining(['Revisão com desconto', 'Kit com desconto']),
    );
    expect((await home()).map((item) => item.title)).not.toContain('Rascunho');

    // Sem imagem nenhuma fica nulo; com foto no item promovido, é ela que destaca o cartão.
    const imageOf = async (title: string) => {
      const res = await request(t.app.getHttpServer()).get(`${base}/cities/socorro/promotions`);
      const rows = (res.body as { data: { title: string; imageUrl: string | null }[] }).data;
      return rows.find((item) => item.title === title)?.imageUrl;
    };
    expect(await imageOf('Kit com desconto')).toBeNull();
    const [owner] = await t.db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.businessId, businessId));
    const [asset] = await t.db
      .insert(mediaAssets)
      .values({
        ownerUserId: owner?.userId ?? '',
        businessId,
        purpose: 'item_photo',
        mediaKind: 'image',
        storageProvider: 'local',
        storageKey: 'private/test/promo-photo',
        mimeType: 'image/webp',
        byteSize: 10,
        width: 480,
        height: 480,
        checksumSha256: 'a'.repeat(64),
        status: 'ready',
        uploadExpiresAt: new Date(),
        uploadedAt: new Date(),
        processedAt: new Date(),
      })
      .returning();
    await t.db.insert(mediaVariants).values({
      mediaId: asset?.id ?? '',
      variantKey: 'card_480',
      format: 'webp',
      storageKey: 'private/media/test/promo-card',
      mimeType: 'image/webp',
      byteSize: 10,
      checksumSha256: 'a'.repeat(64),
    });
    await t.db
      .insert(catalogMedia)
      .values({ businessId, itemId: product.id, mediaId: asset?.id ?? '', sortOrder: 1 });
    expect(await imageOf('Kit com desconto')).toEqual(expect.any(String));
  });
});
