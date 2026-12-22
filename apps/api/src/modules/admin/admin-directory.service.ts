import { Inject, Injectable } from '@nestjs/common';
import type {
  AdminCategory,
  AdminCity,
  AdminDirectory,
  CreateCategory,
  CreateCity,
  UpdateDirectoryEntry,
} from '@bora-marca/contracts';

import { conflict, fieldInvalid, notFound } from '../../common/errors.js';
import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import {
  AdminDirectoryRepository,
  type CategoryRow,
  type CityRow,
} from './admin-directory.repository.js';

const cityView = (row: CityRow): AdminCity => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  stateCode: row.stateCode,
  active: row.status === 'active',
});

const categoryView = (row: CategoryRow): AdminCategory => ({
  id: row.id,
  kind: row.kind,
  name: row.name,
  slug: row.slug,
  parentId: row.parentId,
  active: row.isActive,
});

const duplicate = () =>
  fieldInvalid('slug', 'already_used', 'Já existe com este nome ou endereço.');

/** Cidades e categorias (FR-ADMIN-001). Nada é apagado: desativar tira de novas buscas e escolhas. */
@Injectable()
export class AdminDirectoryService {
  constructor(
    @Inject(AdminDirectoryRepository) private readonly repo: AdminDirectoryRepository,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async directory(): Promise<AdminDirectory> {
    const [cities, categories] = await Promise.all([this.repo.cities(), this.repo.categories()]);
    return { cities: cities.map(cityView), categories: categories.map(categoryView) };
  }

  /** Cidade nova nasce inativa: a ativação é um passo separado e controlado. */
  async createCity(actor: Actor, input: CreateCity): Promise<AdminCity> {
    return this.repo.transaction(async (tx) => {
      const row = await this.repo.addCity(input, tx);
      if (!row) throw duplicate();
      const view = cityView(row);
      await this.record(actor, 'city_created', 'city', row.id, null, view, tx);
      return view;
    });
  }

  async updateCity(actor: Actor, id: string, input: UpdateDirectoryEntry): Promise<AdminCity> {
    return this.repo.transaction(async (tx) => {
      const before = await this.repo.city(id, tx);
      if (!before) throw notFound();
      if (await this.repo.nameTaken(input.name, id, tx)) {
        throw conflict('Já existe uma cidade com este nome.');
      }
      const now = new Date();
      const changed = input.active !== (before.status === 'active');
      const row = await this.repo.updateCity(
        id,
        {
          name: input.name,
          status: input.active ? 'active' : 'inactive',
          updatedAt: now,
          ...(changed ? (input.active ? { activatedAt: now } : { deactivatedAt: now }) : {}),
        },
        tx,
      );
      const view = cityView(row);
      await this.record(actor, 'city_updated', 'city', id, cityView(before), view, tx);
      return view;
    });
  }

  async createCategory(actor: Actor, input: CreateCategory): Promise<AdminCategory> {
    return this.repo.transaction(async (tx) => {
      if (input.parentId) {
        const parent = await this.repo.category(input.parentId, tx);
        // Um nível só, e do mesmo tipo.
        if (!parent || parent.kind !== input.kind || parent.parentId) {
          throw fieldInvalid('parentId', 'invalid_parent', 'Escolha uma categoria principal.');
        }
      }
      const row = await this.repo.addCategory(input, tx);
      if (!row) throw duplicate();
      const view = categoryView(row);
      await this.record(actor, 'category_created', 'category', row.id, null, view, tx);
      return view;
    });
  }

  async updateCategory(
    actor: Actor,
    id: string,
    input: UpdateDirectoryEntry,
  ): Promise<AdminCategory> {
    return this.repo.transaction(async (tx) => {
      const before = await this.repo.category(id, tx);
      if (!before || before.deletedAt) throw notFound();
      const row = await this.repo.updateCategory(
        id,
        { name: input.name, isActive: input.active, updatedAt: new Date() },
        tx,
      );
      const view = categoryView(row);
      await this.record(actor, 'category_updated', 'category', id, categoryView(before), view, tx);
      return view;
    });
  }

  private record(
    actor: Actor,
    action: string,
    targetType: string,
    targetId: string,
    before: unknown,
    after: unknown,
    tx: DbOrTx,
  ) {
    return this.audit.record(
      {
        actorUserId: actor.userId,
        actorType: 'admin',
        action,
        targetType,
        targetId,
        before,
        after,
      },
      tx,
    );
  }
}
