/**
 * Tabelas de aplicação da TASK-003 (DATABASE_SCHEMA §4.1 e §4.13). As de auth ficam em `auth.generated.ts`,
 * gerado pelo Better Auth e nunca editado à mão. Toda FK para `user.id` usa o tipo gerado (`text`).
 */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

import { user } from './auth.generated.js';
import { mediaAssets } from './media.js';
import { cities } from './geography.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const consentType = pgEnum('consent_type', [
  'terms_of_service',
  'privacy_policy',
  'marketing_push',
  'marketing_email',
  'precise_location',
]);
export const consentEvent = pgEnum('consent_event', ['granted', 'revoked']);
export const consentSource = pgEnum('consent_source', ['web', 'mobile', 'admin_import']);
export const adminRole = pgEnum('admin_role', ['support_agent', 'moderator', 'admin']);
export const auditActorType = pgEnum('audit_actor_type', ['user', 'admin', 'system']);

/** Uma conta é de quem contrata ou de quem atende, nunca das duas coisas (ADR 0026). */
export const accountType = pgEnum('account_type', ['customer', 'professional']);

export const userProfiles = pgTable(
  'user_profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: 'restrict' }),
    displayName: text('display_name').notNull(),
    /** Escolhido no cadastro; não há caminho para trocar. */
    accountType: accountType('account_type').notNull().default('customer'),
    phoneE164: text('phone_e164'),
    locale: text('locale').notNull().default('pt-BR'),
    timezone: text('timezone').notNull().default('America/Sao_Paulo'),
    /** Foto opcional e privada (ADR 0023). */
    photoMediaId: uuid('photo_media_id').references((): AnyPgColumn => mediaAssets.id, {
      onDelete: 'set null',
    }),
    quietHoursStartLocal: time('quiet_hours_start_local').notNull().default('20:00'),
    quietHoursEndLocal: time('quiet_hours_end_local').notNull().default('08:00'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
    deletedAt: timestamptz('deleted_at'),
  },
  (t) => [
    check(
      'user_profiles_phone_e164_check',
      sql`${t.phoneE164} IS NULL OR ${t.phoneE164} ~ '^\\+[1-9][0-9]{7,14}$'`,
    ),
    check(
      'user_profiles_display_name_check',
      sql`length(btrim(${t.displayName})) BETWEEN 1 AND 80`,
    ),
    check(
      'user_profiles_quiet_hours_check',
      sql`${t.quietHoursStartLocal} <> ${t.quietHoursEndLocal}`,
    ),
  ],
);

/** Append-only: o estado atual é o evento mais recente por usuário/tipo. UPDATE/DELETE são bloqueados por trigger. */
export const userConsents = pgTable(
  'user_consents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    consentType: consentType('consent_type').notNull(),
    documentVersion: text('document_version').notNull(),
    event: consentEvent('event').notNull(),
    eventKey: text('event_key').notNull().unique(),
    occurredAt: timestamptz('occurred_at').notNull().defaultNow(),
    source: consentSource('source').notNull(),
    ipHash: text('ip_hash'),
    userAgent: text('user_agent'),
  },
  (t) => [
    index('user_consents_user_type_occurred_idx').on(t.userId, t.consentType, t.occurredAt.desc()),
    check('user_consents_document_version_check', sql`length(btrim(${t.documentVersion})) > 0`),
  ],
);

/** Unique `(user_id, role)`: concessão revogada é reativada em vez de duplicada. */
export const adminRoleAssignments = pgTable(
  'admin_role_assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    role: adminRole('role').notNull(),
    grantedByUserId: text('granted_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
    grantedAt: timestamptz('granted_at').notNull().defaultNow(),
    revokedAt: timestamptz('revoked_at'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('admin_role_assignments_user_role_key').on(t.userId, t.role),
    index('admin_role_assignments_active_idx')
      .on(t.userId)
      .where(sql`${t.revokedAt} IS NULL`),
  ],
);

/**
 * Append-only. `target_type`/`target_id` são referência histórica genérica, sem FK (DATABASE_SCHEMA §4.13).
 * `city_id` referencia `cities` (TASK-022).
 */
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorUserId: text('actor_user_id').references(() => user.id, { onDelete: 'restrict' }),
    actorType: auditActorType('actor_type').notNull(),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    requestId: text('request_id'),
    cityId: uuid('city_id').references(() => cities.id, { onDelete: 'restrict' }),
    beforeData: jsonb('before_data'),
    afterData: jsonb('after_data'),
    reason: text('reason'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('audit_logs_target_idx').on(t.targetType, t.targetId, t.createdAt.desc()),
    index('audit_logs_actor_idx').on(t.actorUserId, t.createdAt.desc()),
    check('audit_logs_action_check', sql`${t.action} ~ '^[a-z][a-z0-9_]*$'`),
    check(
      'audit_logs_actor_check',
      sql`(${t.actorType} = 'system' AND ${t.actorUserId} IS NULL) OR (${t.actorType} <> 'system' AND ${t.actorUserId} IS NOT NULL)`,
    ),
  ],
);
