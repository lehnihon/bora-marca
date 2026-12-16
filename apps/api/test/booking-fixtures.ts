import { randomUUID } from 'node:crypto';

import {
  availabilityRules,
  businessCapabilities,
  businesses,
  businessMembers,
  categories,
  cities,
  services,
  serviceStaff,
  staffMembers,
} from '../src/database/schema/index.js';
import { toLocalDateTime, zonedToUtc } from '../src/modules/scheduling/zoned-time.js';
import { signUpVerified, type TestApp } from './helpers.js';

export const ZONE = 'America/Sao_Paulo';
const DAY = 86_400_000;

/** Data civil daqui a `days` dias, no fuso do negócio. */
export const dateIn = (days: number) =>
  toLocalDateTime(new Date(Date.now() + days * DAY), ZONE).slice(0, 10);
export const at = (date: string, time: string) => zonedToUtc(`${date}T${time}`, ZONE).toISOString();

export function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('fixture not created');
  return value;
}

export interface ShopRefs {
  readonly cityId: string;
  readonly categoryId: string;
}

export async function createShopRefs(t: TestApp): Promise<ShopRefs> {
  const [city] = await t.db
    .insert(cities)
    .values({
      name: 'Cidade da Agenda',
      slug: `claims-${randomUUID()}`,
      status: 'active',
      timezone: ZONE,
    })
    .returning({ id: cities.id });
  const [category] = await t.db
    .insert(categories)
    .values({ name: 'Agenda', slug: `agenda-${randomUUID()}`, kind: 'service', isActive: false })
    .returning({ id: categories.id });
  if (!city || !category) throw new Error('fixtures not created');
  return { cityId: city.id, categoryId: category.id };
}

export async function createShop(
  t: TestApp,
  { cityId, categoryId }: ShopRefs,
  options: { staff?: number; price?: 'fixed' | 'on_request' } = {},
) {
  const owner = await signUpVerified(t);
  const slug = `agenda-${randomUUID()}`;
  const [business] = await t.db
    .insert(businesses)
    .values({
      cityId,
      slug,
      name: 'Ateliê da Agenda',
      claimState: 'claimed',
      moderationStatus: 'approved',
    })
    .returning({ id: businesses.id });
  const businessId = must(business).id;
  await t.db
    .insert(businessMembers)
    .values({ businessId, userId: owner.userId, role: 'owner', status: 'active' });
  await t.db.insert(businessCapabilities).values({ businessId, capability: 'scheduled_services' });
  const onRequest = options.price === 'on_request';
  const [service] = await t.db
    .insert(services)
    .values({
      businessId,
      categoryId,
      name: 'Visita técnica',
      slug: 'visita',
      bookingMode: 'scheduled',
      fulfillmentMode: 'at_business',
      priceType: onRequest ? 'on_request' : 'fixed',
      priceMinMinor: onRequest ? null : 9000,
      durationMinutes: 60,
      status: 'published',
    })
    .returning({ id: services.id });
  const serviceId = must(service).id;
  const staffIds: string[] = [];
  for (let index = 0; index < (options.staff ?? 0); index += 1) {
    const [member] = await t.db
      .insert(staffMembers)
      .values({ businessId, displayName: `Profissional ${String(index + 1)}` })
      .returning({ id: staffMembers.id });
    staffIds.push(must(member).id);
    await t.db.insert(serviceStaff).values({ serviceId, staffMemberId: must(member).id });
  }
  await t.db.insert(availabilityRules).values(
    [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      businessId,
      weekday,
      startLocalTime: '08:00',
      endLocalTime: '18:00',
      timezone: ZONE,
    })),
  );
  return { owner, slug, businessId, serviceId, staffIds };
}
export type Shop = Awaited<ReturnType<typeof createShop>>;
