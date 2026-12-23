import { Inject, Injectable } from '@nestjs/common';
import { type ManagedItem, managedItemSchema, type ItemInput } from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { notFound } from '../../../common/errors.js';
import { type PageResult, toPage } from '../../../common/page.js';
import type { DbOrTx } from '../../../database/client.js';
import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';
import { invalidCursor } from '../../businesses/location/neighborhoods.errors.js';
import { slugify } from '../../businesses/location/slugify.js';
import { BusinessAccess } from '../../businesses/management/business-access.js';
import { duplicateItemName, unknownItemCategory } from './items.errors.js';
import { ItemsRepository } from './items.repository.js';

type Row = NonNullable<Awaited<ReturnType<ItemsRepository['find']>>>;

const CAPABILITY = {
  book: 'scheduled_services',
  quote: 'on_demand_services',
  order: 'products',
} as const;

/** `createdAt` só serve ao cursor; o schema do contrato descarta o que não é público. */
const toDto = (row: Row): ManagedItem => managedItemSchema.parse(row);

/** Catálogo de itens do próprio negócio (CATALOG-03), com a mesma regra de acesso da gestão. */
import { EntitlementService } from '../../plans/entitlement.service.js';

@Injectable()
export class ItemsService {
  constructor(
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(ItemsRepository) private readonly repo: ItemsRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async list(
    actor: Actor,
    businessId: string,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<ManagedItem>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    await this.access.assertManages(actor, businessId);
    const rows = await this.repo.page(businessId, limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(toDto);
  }

  async get(actor: Actor, businessId: string, itemId: string): Promise<ManagedItem> {
    await this.access.assertManages(actor, businessId);
    const row = await this.repo.find(businessId, itemId);
    if (!row) throw notFound();
    return toDto(row);
  }

  create(actor: Actor, businessId: string, input: ItemInput): Promise<ManagedItem> {
    return this.save(actor, businessId, null, input);
  }

  update(actor: Actor, businessId: string, itemId: string, input: ItemInput): Promise<ManagedItem> {
    return this.save(actor, businessId, itemId, input);
  }

  archive(actor: Actor, businessId: string, itemId: string): Promise<ManagedItem> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const before = await this.repo.find(businessId, itemId, tx);
      if (!before) throw notFound();
      await this.repo.archive(itemId, tx);
      const after: ManagedItem = { ...toDto(before), status: 'archived' };
      await this.record(actor, 'item_archived', itemId, toDto(before), after, tx);
      return after;
    });
  }

  private save(
    actor: Actor,
    businessId: string,
    itemId: string | null,
    input: ItemInput,
  ): Promise<ManagedItem> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const before = itemId ? await this.repo.find(businessId, itemId, tx) : undefined;
      if (itemId && !before) throw notFound();

      const { categorySlug, ...fields } = input;
      const categoryId = await this.repo.itemCategoryId(categorySlug, tx);
      if (!categoryId) throw unknownItemCategory();
      const slug = slugify(input.name) || 'item';
      if (await this.repo.slugTaken(businessId, slug, itemId, tx)) throw duplicateItemName();

      // Item de pedido é retirado no negócio: não guarda local nem duração de atendimento.
      const values = {
        ...fields,
        categoryId,
        slug,
        ...(input.action === 'order' && { fulfillmentMode: null, durationMinutes: null }),
      };
      // Publicar (ou manter publicado) respeita o limite do plano; rascunho não conta.
      if (input.status === 'published' && before?.status !== 'published') {
        await this.entitlements.assertCanPublish(businessId, itemId, tx);
      }
      let id = itemId;
      if (id) await this.repo.update(id, values, tx);
      else id = await this.repo.insert(businessId, values, tx);
      // Cadastrar o item é a declaração do negócio de que atende desse jeito.
      await this.repo.addCapability(businessId, CAPABILITY[input.action], tx);

      const row = await this.repo.find(businessId, id, tx);
      if (!row) throw new Error('item not found after save');
      const after = toDto(row);
      const action = itemId ? 'item_updated' : 'item_created';
      await this.record(actor, action, id, before && toDto(before), after, tx);
      return after;
    });
  }

  private record(
    actor: Actor,
    action: string,
    itemId: string,
    before: ManagedItem | undefined,
    after: ManagedItem,
    tx: DbOrTx,
  ): Promise<void> {
    return this.audit.record(
      {
        actorUserId: actor.userId,
        actorType: 'user',
        action,
        targetType: 'item',
        targetId: itemId,
        before,
        after,
      },
      tx,
    );
  }
}
