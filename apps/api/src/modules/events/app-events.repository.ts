import { Inject, Injectable } from '@nestjs/common';
import type { AppEventRequest } from '@bora-marca/contracts';
import { and, eq } from 'drizzle-orm';

import { DATABASE, type Database } from '../../database/client.js';
import { appEvents, appointments, orders, serviceRequests } from '../../database/schema/index.js';

const OWNER = {
  appointment: appointments,
  service_request: serviceRequests,
  order: orders,
} as const;

/** Só persiste: a regra de quem pode registrar fica no service. */
@Injectable()
export class AppEventsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async isCustomerOf(userId: string, input: AppEventRequest): Promise<boolean> {
    const table = OWNER[input.subjectType];
    const [row] = await this.db
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.id, input.subjectId), eq(table.customerUserId, userId)));
    return row !== undefined;
  }

  async record(userId: string, input: AppEventRequest): Promise<void> {
    await this.db
      .insert(appEvents)
      .values({
        event: input.event,
        userId,
        subjectType: input.subjectType,
        subjectId: input.subjectId,
      })
      .onConflictDoNothing();
  }
}
