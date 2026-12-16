import { z } from 'zod';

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
});
export type NotificationItem = z.infer<typeof notificationItemSchema>;

export const reminderOffsets = [1440, 60] as const;

const reminderChannelSchema = z.object({
  enabled: z.boolean(),
  offsetsMinutes: z
    .array(z.union([z.literal(1440), z.literal(60)]))
    .min(1)
    .refine((list) => new Set(list).size === list.length, 'Antecedências repetidas.'),
});

/** Só o que a pessoa pode desligar; avisos de segurança não são opcionais. */
export const notificationPreferencesSchema = z.object({
  reminders: z.object({ push: reminderChannelSchema, email: reminderChannelSchema }),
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
