import { Inject, Injectable } from '@nestjs/common';
import {
  type ManagedService,
  managedServiceSchema,
  type ServiceInput,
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
import { duplicateServiceName, unknownServiceCategory } from './services.errors.js';
import { ServicesRepository } from './services.repository.js';

type Row = NonNullable<Awaited<ReturnType<ServicesRepository['find']>>>;

/** `createdAt` só serve ao cursor; o schema do contrato descarta o que não é público. */
const toDto = (row: Row): ManagedService => managedServiceSchema.parse(row);

/** Catálogo de serviços do próprio negócio (CATALOG-03), com a mesma regra de acesso da gestão. */
import { EntitlementService } from '../../plans/entitlement.service.js';

@Injectable()
export class ServicesService {
  constructor(
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(ServicesRepository) private readonly repo: ServicesRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async list(
    actor: Actor,
    businessId: string,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<ManagedService>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    await this.access.assertManages(actor, businessId);
    const rows = await this.repo.page(businessId, limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(toDto);
  }

  async get(actor: Actor, businessId: string, serviceId: string): Promise<ManagedService> {
    await this.access.assertManages(actor, businessId);
    const row = await this.repo.find(businessId, serviceId);
    if (!row) throw notFound();
    return toDto(row);
  }

  create(actor: Actor, businessId: string, input: ServiceInput): Promise<ManagedService> {
    return this.save(actor, businessId, null, input);
  }

  update(
    actor: Actor,
    businessId: string,
    serviceId: string,
    input: ServiceInput,
  ): Promise<ManagedService> {
    return this.save(actor, businessId, serviceId, input);
  }

  archive(actor: Actor, businessId: string, serviceId: string): Promise<ManagedService> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const before = await this.repo.find(businessId, serviceId, tx);
      if (!before) throw notFound();
      await this.repo.archive(serviceId, tx);
      const after: ManagedService = { ...toDto(before), status: 'archived' };
      await this.record(actor, 'service_archived', serviceId, toDto(before), after, tx);
      return after;
    });
  }

  private save(
    actor: Actor,
    businessId: string,
    serviceId: string | null,
    input: ServiceInput,
  ): Promise<ManagedService> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const before = serviceId ? await this.repo.find(businessId, serviceId, tx) : undefined;
      if (serviceId && !before) throw notFound();

      const { categorySlug, ...fields } = input;
      const categoryId = await this.repo.serviceCategoryId(categorySlug, tx);
      if (!categoryId) throw unknownServiceCategory();
      const slug = slugify(input.name) || 'servico';
      if (await this.repo.slugTaken(businessId, slug, serviceId, tx)) throw duplicateServiceName();

      const values = { ...fields, categoryId, slug };
      // Publicar (ou manter publicado) respeita o limite do plano; rascunho não conta.
      if (input.status === 'published' && before?.status !== 'published') {
        await this.entitlements.assertCanPublish(businessId, serviceId, tx);
      }
      let id = serviceId;
      if (id) await this.repo.update(id, values, tx);
      else id = await this.repo.insert(businessId, values, tx);
      // Cadastrar o serviço é a declaração do negócio de que presta esse tipo de atendimento.
      await this.repo.addCapability(
        businessId,
        input.bookingMode === 'scheduled' ? 'scheduled_services' : 'on_demand_services',
        tx,
      );

      const row = await this.repo.find(businessId, id, tx);
      if (!row) throw new Error('service not found after save');
      const after = toDto(row);
      const action = serviceId ? 'service_updated' : 'service_created';
      await this.record(actor, action, id, before && toDto(before), after, tx);
      return after;
    });
  }

  private record(
    actor: Actor,
    action: string,
    serviceId: string,
    before: ManagedService | undefined,
    after: ManagedService,
    tx: DbOrTx,
  ): Promise<void> {
    return this.audit.record(
      {
        actorUserId: actor.userId,
        actorType: 'user',
        action,
        targetType: 'service',
        targetId: serviceId,
        before,
        after,
      },
      tx,
    );
  }
}
