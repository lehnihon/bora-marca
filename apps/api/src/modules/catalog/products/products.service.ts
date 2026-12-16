import { Inject, Injectable } from '@nestjs/common';
import {
  type ManagedProduct,
  managedProductSchema,
  type ProductInput,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { notFound } from '../../../common/errors.js';
import { type PageResult, toPage } from '../../../common/page.js';
import type { DbOrTx } from '../../../database/client.js';
import { AuditLogRepository } from '../../audit/audit-log.repository.js';
import type { Actor } from '../../authz/actor.js';
import { invalidCursor } from '../../businesses/location/neighborhoods.errors.js';
import { slugify } from '../../businesses/location/slugify.js';
import { BusinessAccess } from '../../businesses/management/business-access.js';
import { duplicateProductName, unknownProductCategory } from './products.errors.js';
import { ProductsRepository } from './products.repository.js';

type Row = NonNullable<Awaited<ReturnType<ProductsRepository['find']>>>;

type Groups = Awaited<ReturnType<ProductsRepository['optionGroups']>>;

/** `createdAt` só serve ao cursor; o schema do contrato descarta o que não é público. */
const toDto = (row: Row, groups: Groups): ManagedProduct =>
  managedProductSchema.parse({ ...row, optionGroups: groups.get(row.id) ?? [] });

/** Catálogo de produtos do próprio negócio (CATALOG-03), com a mesma regra de acesso da gestão. */
import { EntitlementService } from '../../plans/entitlement.service.js';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(ProductsRepository) private readonly repo: ProductsRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async list(
    actor: Actor,
    businessId: string,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<ManagedProduct>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    await this.access.assertManages(actor, businessId);
    const rows = await this.repo.page(businessId, limit, after);
    const groups = await this.repo.optionGroups(rows.map((row) => row.id));
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map((row) =>
      toDto(row, groups),
    );
  }

  async get(actor: Actor, businessId: string, productId: string): Promise<ManagedProduct> {
    await this.access.assertManages(actor, businessId);
    const row = await this.repo.find(businessId, productId);
    if (!row) throw notFound();
    return toDto(row, await this.repo.optionGroups([row.id]));
  }

  create(actor: Actor, businessId: string, input: ProductInput): Promise<ManagedProduct> {
    return this.save(actor, businessId, null, input);
  }

  update(
    actor: Actor,
    businessId: string,
    productId: string,
    input: ProductInput,
  ): Promise<ManagedProduct> {
    return this.save(actor, businessId, productId, input);
  }

  archive(actor: Actor, businessId: string, productId: string): Promise<ManagedProduct> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const found = await this.repo.find(businessId, productId, tx);
      if (!found) throw notFound();
      const before = toDto(found, await this.repo.optionGroups([productId], tx));
      await this.repo.archive(productId, tx);
      const after: ManagedProduct = { ...before, status: 'archived' };
      await this.record(actor, 'product_archived', productId, before, after, tx);
      return after;
    });
  }

  private save(
    actor: Actor,
    businessId: string,
    productId: string | null,
    input: ProductInput,
  ): Promise<ManagedProduct> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const found = productId ? await this.repo.find(businessId, productId, tx) : undefined;
      if (productId && !found) throw notFound();
      const before = found && toDto(found, await this.repo.optionGroups([found.id], tx));

      const { categorySlug, optionGroups, ...fields } = input;
      const categoryId = await this.repo.productCategoryId(categorySlug, tx);
      if (!categoryId) throw unknownProductCategory();
      const slug = slugify(input.name) || 'produto';
      if (await this.repo.slugTaken(businessId, slug, productId, tx)) throw duplicateProductName();

      const values = { ...fields, categoryId, slug };
      // Publicar (ou manter publicado) respeita o limite do plano; rascunho não conta.
      if (input.status === 'published' && found?.status !== 'published') {
        await this.entitlements.assertCanPublish(businessId, productId, tx);
      }
      let id = productId;
      if (id) await this.repo.update(id, values, tx);
      else id = await this.repo.insert(businessId, values, tx);
      await this.repo.replaceOptionGroups(id, optionGroups, tx);
      // Cadastrar o produto é a declaração do negócio de que vende produtos.
      await this.repo.addCapability(businessId, tx);

      const row = await this.repo.find(businessId, id, tx);
      if (!row) throw new Error('service not found after save');
      const after = toDto(row, await this.repo.optionGroups([id], tx));
      const action = productId ? 'product_updated' : 'product_created';
      await this.record(actor, action, id, before, after, tx);
      return after;
    });
  }

  private record(
    actor: Actor,
    action: string,
    productId: string,
    before: ManagedProduct | undefined,
    after: ManagedProduct,
    tx: DbOrTx,
  ): Promise<void> {
    return this.audit.record(
      {
        actorUserId: actor.userId,
        actorType: 'user',
        action,
        targetType: 'product',
        targetId: productId,
        before,
        after,
      },
      tx,
    );
  }
}
