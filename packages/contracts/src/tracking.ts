import { z } from 'zod';

import { uuidSchema } from './primitives.js';

/** Versão do texto de consentimento mostrado ao profissional. */
export const TRACKING_CONSENT_VERSION = '2026-12-18';

export const trackingStatusSchema = z.enum([
  'inactive',
  'active',
  'arrived',
  'completed',
  'cancelled',
  'expired',
]);
export type TrackingStatus = z.infer<typeof trackingStatusSchema>;

export const trackingPointInputSchema = z.strictObject({
  clientEventId: uuidSchema,
  recordedAt: z.iso.datetime(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracyM: z.int().min(0).max(500),
});
export type TrackingPointInput = z.infer<typeof trackingPointInputSchema>;

export const trackingSessionSchema = z.object({
  id: uuidSchema,
  status: trackingStatusSchema,
  /** Quem consentiu é quem envia as posições. */
  canShare: z.boolean(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime(),
  lastPointAt: z.iso.datetime().nullable(),
  /** Sem posição nova há mais de 120 segundos. */
  stale: z.boolean(),
  position: z
    .object({ latitude: z.number(), longitude: z.number(), accuracyM: z.int() })
    .nullable(),
});
export type TrackingSession = z.infer<typeof trackingSessionSchema>;

/** Texto mostrado antes de consentir; mudar o texto muda a versão. */
export const TRACKING_CONSENT_TEXT =
  'Se você compartilhar, sua posição é enviada a cada 30 segundos, só enquanto esta tela estiver ' +
  'aberta, para o cliente e para quem gerencia o negócio. Para quando você chegar, concluir, ' +
  'cancelar ou tocar em parar, e dura no máximo 12 horas. Os pontos são apagados em até 24 horas ' +
  'depois do fim. Compartilhar é opcional.';

/** Acesso excepcional do suporte: um caso, uma justificativa e um prazo (FR-TRACKING-003). */
export const trackingAccessRequestSchema = z.strictObject({
  sourceType: z.enum(['appointment', 'service_request']),
  sourceId: uuidSchema,
  caseReference: z
    .string()
    .trim()
    .min(3, 'Informe o número ou a referência do caso.')
    .max(60, 'Use até 60 caracteres.'),
  justification: z
    .string()
    .trim()
    .min(10, 'Explique em pelo menos 10 caracteres.')
    .max(500, 'Use até 500 caracteres.'),
  minutes: z.int().min(5, 'No mínimo 5 minutos.').max(60, 'No máximo 60 minutos.'),
});
export type TrackingAccessRequest = z.infer<typeof trackingAccessRequestSchema>;

export const trackingAccessGrantSchema = z.object({
  id: uuidSchema,
  expiresAt: z.iso.datetime(),
});
export type TrackingAccessGrant = z.infer<typeof trackingAccessGrantSchema>;
