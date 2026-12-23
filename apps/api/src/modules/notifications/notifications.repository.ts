import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gte, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm';

import type { CursorKey } from '../../common/cursor.js';
import { DATABASE, type Database, type DbOrTx } from '../../database/client.js';
import {
  cities,
  deviceTokens,
  notificationDeliveries,
  notificationPreferences,
  notifications,
  outboxEvents,
  user,
  userProfiles,
} from '../../database/schema/index.js';
import type { NotificationDraft } from './events.js';
import type { NotificationRow } from './revalidator.js';

export type DeliveryRow = typeof notificationDeliveries.$inferSelect;
export type PreferenceRow = typeof notificationPreferences.$inferSelect;

const SENDING_LEASE_MS = 120_000;

/** Vencida, ou presa em `sending` por um processo que morreu. */
const claimable = (now: Date) =>
  or(
    and(
      inArray(notificationDeliveries.status, ['pending', 'retrying']),
      lte(notificationDeliveries.nextAttemptAt, now),
    ),
    and(
      eq(notificationDeliveries.status, 'sending'),
      lt(notificationDeliveries.updatedAt, new Date(now.getTime() - SENDING_LEASE_MS)),
    ),
  );

@Injectable()
export class NotificationsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  transaction<T>(run: (tx: DbOrTx) => Promise<T>): Promise<T> {
    return this.db.transaction(run);
  }

  async cityName(cityId: string | null, db: DbOrTx) {
    if (cityId === null) return '';
    const [row] = await db.select({ name: cities.name }).from(cities).where(eq(cities.id, cityId));
    return row?.name ?? '';
  }

  /** Destinatário com o que decide canais e horário. */
  async recipient(userId: string, db: DbOrTx) {
    const [row] = await db
      .select({
        email: user.email,
        emailVerified: user.emailVerified,
        timezone: userProfiles.timezone,
        quietStart: userProfiles.quietHoursStartLocal,
        quietEnd: userProfiles.quietHoursEndLocal,
      })
      .from(user)
      .leftJoin(userProfiles, eq(userProfiles.userId, user.id))
      .where(eq(user.id, userId));
    return row;
  }

  preferences(userId: string, db: DbOrTx = this.db): Promise<PreferenceRow[]> {
    return db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));
  }

  async savePreference(
    values: typeof notificationPreferences.$inferInsert,
    db: DbOrTx,
  ): Promise<void> {
    await db
      .insert(notificationPreferences)
      .values(values)
      .onConflictDoUpdate({
        target: [
          notificationPreferences.userId,
          notificationPreferences.notificationType,
          notificationPreferences.channel,
        ],
        set: {
          enabled: values.enabled,
          reminderOffsetsMinutes: values.reminderOffsetsMinutes ?? null,
          updatedAt: new Date(),
        },
      });
  }

  activeTokens(userId: string, db: DbOrTx) {
    return db
      .select()
      .from(deviceTokens)
      .where(and(eq(deviceTokens.userId, userId), isNull(deviceTokens.revokedAt)));
  }

  async token(tokenId: string) {
    const [row] = await this.db.select().from(deviceTokens).where(eq(deviceTokens.id, tokenId));
    return row;
  }

  /** O mesmo aparelho pode trocar de conta: o token passa a ser de quem o registrou por último. */
  async saveToken(values: typeof deviceTokens.$inferInsert): Promise<string> {
    const [row] = await this.db
      .insert(deviceTokens)
      .values(values)
      .onConflictDoUpdate({
        target: [deviceTokens.providerKey, deviceTokens.tokenHash],
        set: {
          userId: values.userId,
          platform: values.platform,
          deviceName: values.deviceName ?? null,
          tokenCiphertext: values.tokenCiphertext,
          lastSeenAt: new Date(),
          revokedAt: null,
          updatedAt: new Date(),
        },
      })
      .returning({ id: deviceTokens.id });
    if (!row) throw new Error('device token not saved');
    return row.id;
  }

  async revokeToken(tokenId: string, userId?: string): Promise<boolean> {
    const rows = await this.db
      .update(deviceTokens)
      .set({ revokedAt: new Date(), updatedAt: new Date() })
      .where(
        and(eq(deviceTokens.id, tokenId), userId ? eq(deviceTokens.userId, userId) : undefined),
      )
      .returning({ id: deviceTokens.id });
    return rows.length > 0;
  }

  /** `null` quando o aviso já existia. */
  async insert(draft: NotificationDraft, scheduledFor: Date, tx: DbOrTx) {
    const [row] = await tx
      .insert(notifications)
      .values({
        userId: draft.userId,
        notificationType: draft.type,
        cityId: draft.cityId,
        isCritical: draft.critical,
        title: draft.title,
        body: draft.body,
        data: draft.data,
        deduplicationKey: draft.deduplicationKey,
        scheduledFor,
      })
      .onConflictDoNothing()
      .returning();
    return row ?? null;
  }

  async insertDeliveries(values: (typeof notificationDeliveries.$inferInsert)[], tx: DbOrTx) {
    if (values.length > 0) {
      await tx.insert(notificationDeliveries).values(values).onConflictDoNothing();
    }
  }

  async setStatus(id: string, status: NotificationRow['status'], db: DbOrTx = this.db) {
    await db
      .update(notifications)
      .set({ status, updatedAt: new Date() })
      .where(eq(notifications.id, id));
  }

  /** Cancela o que ainda não saiu; o que já foi aceito pelo canal não muda. */
  async cancelBySubject(
    subject: string,
    types: NotificationRow['notificationType'][],
    tx: DbOrTx,
    audience?: string,
  ) {
    const open = await tx
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          sql`${notifications.data} ->> 'subject' = ${subject}`,
          audience ? sql`${notifications.data} ->> 'audience' = ${audience}` : undefined,
          inArray(notifications.notificationType, types),
          inArray(notifications.status, ['queued', 'processing']),
        ),
      )
      .for('update');
    if (open.length === 0) return 0;
    const ids = open.map((row) => row.id);
    await tx
      .update(notificationDeliveries)
      .set({ status: 'suppressed', updatedAt: new Date() })
      .where(
        and(
          inArray(notificationDeliveries.notificationId, ids),
          inArray(notificationDeliveries.status, ['pending', 'retrying']),
        ),
      );
    // Como nada saiu, a identidade fica livre para um novo agendamento no mesmo horário.
    await tx
      .update(notifications)
      .set({
        status: 'cancelled',
        deduplicationKey: sql`${notifications.deduplicationKey} || '|cancelled|' || ${notifications.id}::text`,
        updatedAt: new Date(),
      })
      .where(inArray(notifications.id, ids));
    return ids.length;
  }

  /** Entregas vencidas, já marcadas como `sending` para um só processo. */
  async claimDue(now: Date, limit = 50): Promise<DeliveryRow[]> {
    return this.db.transaction(async (tx) => {
      const due = await tx
        .select({ id: notificationDeliveries.id })
        .from(notificationDeliveries)
        .where(claimable(now))
        .orderBy(asc(notificationDeliveries.nextAttemptAt))
        .limit(limit)
        .for('update', { skipLocked: true });
      if (due.length === 0) return [];
      return tx
        .update(notificationDeliveries)
        .set({ status: 'sending', updatedAt: now })
        .where(
          inArray(
            notificationDeliveries.id,
            due.map((row) => row.id),
          ),
        )
        .returning();
    });
  }

  /** O `UPDATE` condicional é o lease: só um consumidor recebe a linha. */
  async claimOne(id: string, now: Date): Promise<DeliveryRow | undefined> {
    const [row] = await this.db
      .update(notificationDeliveries)
      .set({ status: 'sending', updatedAt: now })
      .where(and(eq(notificationDeliveries.id, id), claimable(now)))
      .returning();
    return row;
  }

  async dueDeliveryIds(now: Date, limit = 500): Promise<string[]> {
    const rows = await this.db
      .select({ id: notificationDeliveries.id })
      .from(notificationDeliveries)
      .where(claimable(now))
      .orderBy(asc(notificationDeliveries.nextAttemptAt))
      .limit(limit);
    return rows.map((row) => row.id);
  }

  async notification(id: string): Promise<NotificationRow | undefined> {
    const [row] = await this.db.select().from(notifications).where(eq(notifications.id, id));
    return row;
  }

  async updateDelivery(id: string, values: Partial<DeliveryRow>): Promise<void> {
    await this.db
      .update(notificationDeliveries)
      .set({ ...values, updatedAt: values.updatedAt ?? new Date() })
      .where(eq(notificationDeliveries.id, id));
  }

  deliveryStatuses(notificationId: string) {
    return this.db
      .select({ status: notificationDeliveries.status })
      .from(notificationDeliveries)
      .where(eq(notificationDeliveries.notificationId, notificationId));
  }

  /** Caixa da própria conta, das mais recentes; devolve `limit + 1` linhas. */
  /** O que já pode aparecer na caixa desta pessoa. */
  private visible(userId: string, now: Date) {
    return and(
      eq(notifications.userId, userId),
      sql`${notifications.status} <> 'cancelled'`,
      lte(notifications.scheduledFor, now),
    );
  }

  async unreadCount(userId: string, now: Date): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(this.visible(userId, now), isNull(notifications.readAt)));
    return row?.count ?? 0;
  }

  /** Falso se o aviso não é desta pessoa; repetir mantém a primeira leitura. */
  async markRead(id: string, userId: string, now: Date): Promise<boolean> {
    const rows = await this.db
      .update(notifications)
      .set({ readAt: sql`coalesce(${notifications.readAt}, ${now.toISOString()}::timestamptz)` })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning({ id: notifications.id });
    return rows.length > 0;
  }

  async markAllRead(userId: string, now: Date): Promise<void> {
    await this.db
      .update(notifications)
      .set({ readAt: now })
      .where(and(this.visible(userId, now), isNull(notifications.readAt)));
  }

  inbox(userId: string, now: Date, limit: number, after: CursorKey | null, onlyUnread = false) {
    // A data do aviso é quando ele passa a valer: um lembrete nasce bem antes disso.
    const at = sql`date_trunc('milliseconds', ${notifications.scheduledFor})`;
    return this.db
      .select()
      .from(notifications)
      .where(
        and(
          this.visible(userId, now),
          onlyUnread ? isNull(notifications.readAt) : undefined,
          after
            ? sql`(${at}, ${notifications.id}) < (${after.at.toISOString()}::timestamptz, ${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(desc(at), desc(notifications.id))
      .limit(limit + 1);
  }

  failedDeliveries(limit: number) {
    return this.db
      .select({ delivery: notificationDeliveries, title: notifications.title })
      .from(notificationDeliveries)
      .innerJoin(notifications, eq(notifications.id, notificationDeliveries.notificationId))
      .where(eq(notificationDeliveries.status, 'failed'))
      .orderBy(desc(notificationDeliveries.updatedAt))
      .limit(limit);
  }

  /** Contagens por canal e status nas últimas 24 horas, sem nenhum conteúdo. */
  async deliveryCounts(since: Date) {
    return this.db
      .select({
        channel: notificationDeliveries.channel,
        status: notificationDeliveries.status,
        count: sql<number>`count(*)::int`,
      })
      .from(notificationDeliveries)
      .where(gte(notificationDeliveries.createdAt, since))
      .groupBy(notificationDeliveries.channel, notificationDeliveries.status);
  }

  /** Vencimento mais antigo entre as entregas ainda sem envio. */
  async oldestDue(now: Date): Promise<Date | null> {
    const [row] = await this.db
      .select({ at: sql<Date | null>`min(${notificationDeliveries.nextAttemptAt})` })
      .from(notificationDeliveries)
      .where(
        and(
          inArray(notificationDeliveries.status, ['pending', 'retrying']),
          lte(notificationDeliveries.nextAttemptAt, now),
        ),
      );
    return row?.at ? new Date(row.at) : null;
  }

  async failedEventCount(): Promise<number> {
    const [row] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(outboxEvents)
      .where(eq(outboxEvents.status, 'failed'));
    return row?.total ?? 0;
  }

  /** Só entregas falhas voltam à fila; a identidade de idempotência é a mesma. */
  async requeue(deliveryId: string, tx: DbOrTx) {
    const [row] = await tx
      .update(notificationDeliveries)
      .set({
        status: 'pending',
        attemptCount: 0,
        nextAttemptAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(eq(notificationDeliveries.id, deliveryId), eq(notificationDeliveries.status, 'failed')),
      )
      .returning({ notificationId: notificationDeliveries.notificationId });
    if (row) await this.setStatus(row.notificationId, 'queued', tx);
    return row;
  }
}
