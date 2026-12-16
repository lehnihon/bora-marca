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
import { ManagementRepository } from '../../businesses/management/management.repository.js';
import { duplicateProductName, unknownProductCategory } from './products.errors.js';
import { ProductsRepository } from './products.repository.js';

type Row = NonNullable<Awaited<ReturnType<ProductsRepository['find']>>>;

/** `createdAt` só serve ao cursor; o schema do contrato descarta o que não é público. */
const toDto = (row: Row): ManagedProduct => managedProductSchema.parse(row);

/** Catálogo de produtos do próprio negócio (CATALOG-03), com a mesma regra de acesso da gestão. */
@Injectable()
export class ProductsService {
  constructor(
    @Inject(ProductsRepository) private readonly repo: ProductsRepository,
    @Inject(ManagementRepository) private readonly management: ManagementRepository,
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
    await this.assertManages(actor, businessId);
    const rows = await this.repo.page(businessId, limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(toDto);
  }

  async get(actor: Actor, businessId: string, productId: string): Promise<ManagedProduct> {
    await this.assertManages(actor, businessId);
    const row = await this.repo.find(businessId, productId);
    if (!row) throw notFound();
    return toDto(row);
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
      await this.assertManages(actor, businessId, tx);
      const before = await this.repo.find(businessId, productId, tx);
      if (!before) throw notFound();
      await this.repo.archive(productId, tx);
      const after: ManagedProduct = { ...toDto(before), status: 'archived' };
      await this.record(actor, 'product_archived', productId, toDto(before), after, tx);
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
      await this.assertManages(actor, businessId, tx);
      const before = productId ? await this.repo.find(businessId, productId, tx) : undefined;
      if (productId && !before) throw notFound();

      const { categorySlug, ...fields } = input;
      const categoryId = await this.repo.productCategoryId(categorySlug, tx);
      if (!categoryId) throw unknownProductCategory();
      const slug = slugify(input.name) || 'produto';
      if (await this.repo.slugTaken(businessId, slug, productId, tx)) throw duplicateProductName();

      const values = { ...fields, categoryId, slug };
      let id = productId;
      if (id) await this.repo.update(id, values, tx);
      else id = await this.repo.insert(businessId, values, tx);
      // Cadastrar o produto é a declaração do negócio de que vende produtos.
      await this.repo.addCapability(businessId, tx);

      const row = await this.repo.find(businessId, id, tx);
      if (!row) throw new Error('service not found after save');
      const after = toDto(row);
      const action = productId ? 'product_updated' : 'product_created';
      await this.record(actor, action, id, before && toDto(before), after, tx);
      return after;
    });
  }

  private async assertManages(actor: Actor, businessId: string, tx?: DbOrTx): Promise<void> {
    if (!(await this.management.findManaged(actor.userId, businessId, tx))) throw notFound();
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
