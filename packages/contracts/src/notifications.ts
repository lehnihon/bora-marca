import { z } from 'zod';

import { cursorPageQuerySchema } from './pagination.js';

import { uuidSchema } from './primitives.js';

export const notificationChannelSchema = z.enum(['push', 'email']);
export type NotificationChannel = z.infer<typeof notificationChannelSchema>;

export const notificationItemSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  body: z.string(),
  /** Caminho relativo no app; a autorização é revalidada ao abrir. */
  route: z.string().nullable(),
  createdAt: z.iso.datetime(),
  readAt: z.iso.datetime().nullable(),
});
export type NotificationItem = z.infer<typeof notificationItemSchema>;

/** Caixa de avisos; `unread=true` traz só o que ainda não foi lido. */
export const inboxQuerySchema = cursorPageQuerySchema.extend({
  unread: z.enum(['true']).optional(),
});
export type InboxQuery = z.infer<typeof inboxQuerySchema>;

export const unreadCountSchema = z.object({ count: z.number().int().min(0) });
export type UnreadCount = z.infer<typeof unreadCountSchema>;

export const reminderOffsets = [1440, 60] as const;

const reminderChannelSchema = z.object({
  enabled: z.boolean(),
  offsetsMinutes: z
    .array(z.union([z.literal(1440), z.literal(60)]))
    .min(1)
    .refine((list) => new Set(list).size === list.length, 'Antecedências repetidas.'),
});

/** Só o que a pessoa pode desligar; avisos de segurança não são opcionais. Todo aviso também vai à caixa interna. */
export const notificationPreferencesSchema = z.object({
  reminders: z.object({ push: reminderChannelSchema }),
});
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

export const deviceTokenInputSchema = z.object({
  platform: z.enum(['ios', 'android', 'web']),
  token: z.string().min(16).max(4096),
  deviceName: z.string().trim().min(1).max(80).nullable(),
});
export type DeviceTokenInput = z.infer<typeof deviceTokenInputSchema>;
export const deviceTokenSchema = z.object({ id: uuidSchema });

export const failedDeliverySchema = z.object({
  id: uuidSchema,
  channel: notificationChannelSchema,
  destinationMasked: z.string().nullable(),
  title: z.string(),
  attemptCount: z.number().int(),
  errorCode: z.string().nullable(),
  updatedAt: z.iso.datetime(),
});
export type FailedDelivery = z.infer<typeof failedDeliverySchema>;

export const whatsappLinkSchema = z.object({ businessName: z.string(), url: z.url() });
export type WhatsappLink = z.infer<typeof whatsappLinkSchema>;

/** Saúde das entregas nas últimas 24 horas e da fila hoje. Só contagens: sem destino, título ou conteúdo. */
export const deliverySummarySchema = z.object({
  last24h: z.array(
    z.object({
      channel: notificationChannelSchema,
      status: z.string(),
      count: z.number().int().min(0),
    }),
  ),
  /** Idade, em segundos, da entrega vencida mais antiga ainda sem envio. `null` se a fila está em dia. */
  oldestDueSeconds: z.number().int().min(0).nullable(),
  failedEvents: z.number().int().min(0),
});
export type DeliverySummary = z.infer<typeof deliverySummarySchema>;

/**
 * Versão do contrato dos eventos de domínio da outbox e catálogo dos tipos. Todo evento novo entra aqui, com
 * documentação em `docs/runbooks/notifications.md`; mudar o formato de um existente exige nova versão.
 */
export const NOTIFICATION_EVENT_VERSION = 1;
export const NOTIFICATION_EVENT_TYPES = [
  'appointment.requested',
  'appointment.booked',
  'appointment.confirmed',
  'appointment.on_the_way',
  'appointment.started',
  'appointment.rejected',
  'appointment.cancelled',
  'appointment.expired',
  'appointment.reschedule_proposed',
  'appointment.rescheduled',
  'appointment.reschedule_rejected',
  'appointment.reassigned',
  'appointment.completed',
  'appointment.no_show',
  'appointment.disputed',
  'quote_request.created',
  'quote_request.invited',
  'quote_request.quoted',
  'quote_request.accepted',
  'quote_request.declined',
  'quote_request.cancelled',
  'quote_request.expired',
  'quote_request.on_the_way',
  'quote_request.started',
  'quote_request.completed',
  'quote_request.disputed',
  'order.created',
  'order.confirmed',
  'order.rejected',
  'order.preparing',
  'order.ready_for_pickup',
  'order.completed',
  'order.cancelled',
  'order.expired',
  'order.disputed',
  'claim.approved',
  'claim.rejected',
  'subscription.entitlement_changed',
  'tracking.arrived',
  'tracking.ended',
  'review.received',
  'review.moderation_updated',
] as const;
export const notificationEventTypeSchema = z.enum(NOTIFICATION_EVENT_TYPES);
export type NotificationEventType = z.infer<typeof notificationEventTypeSchema>;

/** Envelope gravado na outbox: versão do contrato e o evento, que leva só identificadores e rótulos mínimos. */
export const notificationEventEnvelopeSchema = z.object({
  version: z.literal(NOTIFICATION_EVENT_VERSION),
  event: z.looseObject({
    type: notificationEventTypeSchema,
    recipientUserId: z.string().min(1),
    version: z.number().int().min(0),
  }),
});
export type NotificationEventEnvelope = z.infer<typeof notificationEventEnvelopeSchema>;
