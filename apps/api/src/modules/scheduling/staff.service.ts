import { Inject, Injectable } from '@nestjs/common';
import type { ManagedStaff, StaffInput } from '@bora-marca/contracts';

import { decodeCursor } from '../../common/cursor.js';
import { notFound } from '../../common/errors.js';
import { type PageResult, toPage } from '../../common/page.js';
import type { DbOrTx } from '../../database/client.js';
import { AuditLogRepository } from '../audit/audit-log.repository.js';
import type { Actor } from '../authz/actor.js';
import { invalidCursor } from '../businesses/location/neighborhoods.errors.js';
import { BusinessAccess } from '../businesses/management/business-access.js';
import { alreadySelf, unknownService } from './scheduling.errors.js';
import { StaffRepository } from './staff.repository.js';

type Row = NonNullable<Awaited<ReturnType<StaffRepository['find']>>>;
type Link = Awaited<ReturnType<StaffRepository['serviceLinks']>>[number];

const toDto = (actor: Actor, row: Row, links: readonly Link[]): ManagedStaff => ({
  id: row.id,
  displayName: row.displayName,
  bio: row.bio,
  isActive: row.isActive,
  isSelf: row.userId === actor.userId,
  serviceIds: links.filter((link) => link.staffId === row.id).map((link) => link.serviceId),
});

/** Equipe do próprio negócio (CATALOG-03); remover preserva a linha para o histórico de reservas. */
@Injectable()
export class StaffService {
  constructor(
    @Inject(StaffRepository) private readonly repo: StaffRepository,
    @Inject(BusinessAccess) private readonly access: BusinessAccess,
    @Inject(AuditLogRepository) private readonly audit: AuditLogRepository,
  ) {}

  async list(
    actor: Actor,
    businessId: string,
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<ManagedStaff>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    await this.access.assertManages(actor, businessId);
    const rows = await this.repo.page(businessId, limit, after);
    const links = await this.repo.serviceLinks(rows.map((row) => row.id));
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map((row) =>
      toDto(actor, row, links),
    );
  }

  async get(actor: Actor, businessId: string, staffId: string): Promise<ManagedStaff> {
    await this.access.assertManages(actor, businessId);
    const row = await this.repo.find(businessId, staffId);
    if (!row) throw notFound();
    return toDto(actor, row, await this.repo.serviceLinks([staffId]));
  }

  create(actor: Actor, businessId: string, input: StaffInput): Promise<ManagedStaff> {
    return this.save(actor, businessId, null, input);
  }

  update(
    actor: Actor,
    businessId: string,
    staffId: string,
    input: StaffInput,
  ): Promise<ManagedStaff> {
    return this.save(actor, businessId, staffId, input);
  }

  remove(actor: Actor, businessId: string, staffId: string): Promise<ManagedStaff> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const row = await this.repo.find(businessId, staffId, tx);
      if (!row) throw notFound();
      const before = toDto(actor, row, await this.repo.serviceLinks([staffId], tx));
      await this.repo.remove(staffId, tx);
      const after = { ...before, isActive: false };
      await this.record(actor, 'staff_removed', staffId, before, after, tx);
      return after;
    });
  }

  private save(
    actor: Actor,
    businessId: string,
    staffId: string | null,
    input: StaffInput,
  ): Promise<ManagedStaff> {
    return this.repo.transaction(async (tx) => {
      await this.access.assertManages(actor, businessId, tx);
      const current = staffId ? await this.repo.find(businessId, staffId, tx) : undefined;
      if (staffId && !current) throw notFound();
      const before =
        current && toDto(actor, current, await this.repo.serviceLinks([current.id], tx));

      const serviceIds = [...new Set(input.serviceIds)];
      if ((await this.repo.countServices(businessId, serviceIds, tx)) !== serviceIds.length) {
        throw unknownService();
      }
      // Sem marcar “sou eu”, o vínculo de outra conta é mantido e só o próprio é desfeito.
      const kept = current?.userId === actor.userId ? null : (current?.userId ?? null);
      const userId = input.isSelf ? actor.userId : kept;
      if (input.isSelf && (await this.repo.userLinked(businessId, actor.userId, staffId, tx))) {
        throw alreadySelf();
      }

      const values = {
        displayName: input.displayName,
        bio: input.bio,
        isActive: input.isActive,
        userId,
      };
      let id = staffId;
      if (id) await this.repo.update(id, values, tx);
      else id = await this.repo.insert(businessId, values, tx);
      await this.repo.replaceServices(id, serviceIds, tx);

      const row = await this.repo.find(businessId, id, tx);
      if (!row) throw new Error('staff not found after save');
      const after = toDto(actor, row, await this.repo.serviceLinks([id], tx));
      const action = staffId ? 'staff_updated' : 'staff_created';
      await this.record(actor, action, id, before, after, tx);
      return after;
    });
  }

  private record(
    actor: Actor,
    action: string,
    staffId: string,
    before: ManagedStaff | undefined,
    after: ManagedStaff,
    tx: DbOrTx,
  ): Promise<void> {
    return this.audit.record(
      {
        actorUserId: actor.userId,
        actorType: 'user',
        action,
        targetType: 'staff_member',
        targetId: staffId,
        before,
        after,
      },
      tx,
    );
  }
}
