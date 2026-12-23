import { z } from 'zod';

import { TRACKING_CONSENT_VERSION } from './tracking.js';

import { slugSchema } from './location.js';
import { uuidSchema } from './primitives.js';
import { localDateTimeSchema } from './scheduling.js';

export const appointmentStatusSchema = z.enum([
  'pending_provider',
  'confirmed',
  'on_the_way',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
  'expired',
  'no_show',
]);
export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;

export const directPaymentMethodSchema = z.enum([
  'pix',
  'cash',
  'provider_card_machine',
  'other_direct',
]);
export type DirectPaymentMethod = z.infer<typeof directPaymentMethodSchema>;

const referencePrice = {
  priceType: z.enum(['fixed', 'from', 'range', 'on_request']),
  /** Nulo quando sob consulta: nunca vira zero. */
  priceMinMinor: z.number().int().nullable(),
  priceMaxMinor: z.number().int().nullable(),
  priceNote: z.string().nullable(),
  currency: z.string(),
};

export const bookingOptionsSchema = z.object({
  businessSlug: slugSchema,
  businessName: z.string(),
  timezone: z.string(),
  items: z.array(
    z.object({
      id: uuidSchema,
      name: z.string(),
      durationMinutes: z.number().int(),
      ...referencePrice,
      cancellationPolicy: z.string().nullable(),
      fulfillment: z.enum(['at_business', 'at_customer', 'online']),
      /** Vazio: não há escolha de profissional. */
      staff: z.array(z.object({ id: uuidSchema, name: z.string() })),
    }),
  ),
});
export type BookingOptions = z.infer<typeof bookingOptionsSchema>;

export const slotQuerySchema = z.object({
  itemId: uuidSchema,
  staffId: uuidSchema.optional(),
  date: z.iso.date(),
});
export type SlotQuery = z.infer<typeof slotQuerySchema>;

/** Até quantos dias à frente se pode agendar. */
export const BOOKING_HORIZON_DAYS = 90;

/** Intervalo de um mês de calendário, com as bordas das semanas. */
export const CALENDAR_MAX_DAYS = 42;

export const dateRangeShape = { from: z.iso.date(), to: z.iso.date() };

export function refineDateRange(value: { from: string; to: string }, ctx: z.RefinementCtx) {
  const days = (Date.parse(value.to) - Date.parse(value.from)) / 86_400_000;
  if (days < 0 || days >= CALENDAR_MAX_DAYS) {
    ctx.addIssue({ code: 'custom', path: ['to'], message: 'Intervalo de datas inválido.' });
  }
}

export const bookingDaysQuerySchema = z
  .object({ itemId: uuidSchema, staffId: uuidSchema.optional(), ...dateRangeShape })
  .superRefine(refineDateRange);
export type BookingDaysQuery = z.infer<typeof bookingDaysQuerySchema>;

/** Datas (no fuso do negócio) com ao menos um horário livre. */
export const availableDaysSchema = z.array(z.iso.date());

export const slotSchema = z.object({
  startsAt: z.iso.datetime(),
  localStart: localDateTimeSchema,
});
export type Slot = z.infer<typeof slotSchema>;

export const createAppointmentSchema = z.object({
  businessSlug: slugSchema,
  itemId: uuidSchema,
  staffId: uuidSchema.nullable(),
  startsAt: z.iso.datetime(),
  paymentMethod: directPaymentMethodSchema,
  notes: z.string().trim().min(1).max(300).nullable(),
});
export type CreateAppointment = z.infer<typeof createAppointmentSchema>;

export const appointmentActionSchema = z.enum([
  'confirm',
  'reject',
  'cancel',
  'on_the_way',
  'start',
  'complete',
  'no_show',
  'reschedule',
  'decide_reschedule',
  'reassign',
  'dispute',
  'report_paid',
]);
export type AppointmentAction = z.infer<typeof appointmentActionSchema>;

export const appointmentSchema = z.object({
  id: uuidSchema,
  businessId: uuidSchema,
  businessSlug: slugSchema,
  businessName: z.string(),
  itemId: uuidSchema,
  itemName: z.string(),
  staffId: uuidSchema.nullable(),
  staffName: z.string().nullable(),
  status: appointmentStatusSchema,
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  timezone: z.string(),
  durationMinutes: z.number().int(),
  ...referencePrice,
  cancellationPolicy: z.string().nullable(),
  /** Endereço da unidade, só para quem participa de um horário confirmado. */
  address: z.string().nullable(),
  paymentMethod: directPaymentMethodSchema,
  paymentStatus: z.enum(['pending', 'reported_paid', 'reported_refunded']),
  /** Quem declarou o pagamento; não é verificação financeira. */
  paymentReportedBy: z.enum(['customer', 'provider']).nullable(),
  role: z.enum(['customer', 'provider']),
  /** Só para quem atende. */
  customerName: z.string().nullable(),
  customerPhone: z.string().nullable(),
  /** Só para quem atende, com o horário confirmado (ADR 0023). */
  customerPhotoUrl: z.url().nullable(),
  notes: z.string().nullable(),
  statusReason: z.string().nullable(),
  disputed: z.boolean(),
  /** O horário já passou e ninguém deu baixa. */
  awaitingUpdate: z.boolean(),
  /** Há um bloqueio de agenda sobre este horário. */
  conflict: z.boolean(),
  proposal: z
    .object({ startsAt: z.iso.datetime(), byMe: z.boolean(), expiresAt: z.iso.datetime() })
    .nullable(),
  actions: z.array(appointmentActionSchema),
});
export type Appointment = z.infer<typeof appointmentSchema>;

export const appointmentTransitionSchema = z
  .object({
    action: z.enum(['confirm', 'reject', 'cancel', 'on_the_way', 'start', 'complete', 'no_show']),
    reason: z.string().trim().min(3).max(300).nullable(),
    /** Só com `on_the_way`: consentimento para compartilhar a posição neste deslocamento. */
    trackingConsentVersion: z.literal(TRACKING_CONSENT_VERSION).optional(),
  })
  .superRefine((value, ctx) => {
    if ((value.action === 'reject' || value.action === 'cancel') && !value.reason) {
      ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Informe o motivo.' });
    }
  });
export type AppointmentTransition = z.infer<typeof appointmentTransitionSchema>;

export const rescheduleSchema = z.object({
  startsAt: localDateTimeSchema,
});
export type Reschedule = z.infer<typeof rescheduleSchema>;

export const rescheduleDecisionSchema = z.object({ decision: z.enum(['accept', 'reject']) });
export type RescheduleDecision = z.infer<typeof rescheduleDecisionSchema>;

export const reassignSchema = z.object({ staffId: uuidSchema });
export type Reassign = z.infer<typeof reassignSchema>;

export const disputeSchema = z.object({ reason: z.string().trim().min(10).max(500) });
export type Dispute = z.infer<typeof disputeSchema>;

export const agendaQuerySchema = z.object({
  from: z.iso.date(),
  days: z.coerce.number().int().min(1).max(42),
  staffId: uuidSchema.optional(),
  itemId: uuidSchema.optional(),
  locationId: uuidSchema.optional(),
  status: appointmentStatusSchema.optional(),
  /** Só o que está atribuído a quem consulta. */
  mine: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});
export type AgendaQuery = z.infer<typeof agendaQuerySchema>;

export const agendaSchema = z.object({
  businessName: z.string(),
  timezone: z.string(),
  canSeeAll: z.boolean(),
  staff: z.array(z.object({ id: uuidSchema, name: z.string() })),
  items: z.array(z.object({ id: uuidSchema, name: z.string() })),
  locations: z.array(z.object({ id: uuidSchema, name: z.string() })),
  /** `null` para quem não administra o negócio. */
  operationalAlerts: z.boolean().nullable(),
  appointments: z.array(appointmentSchema),
});
export type Agenda = z.infer<typeof agendaSchema>;

export const operationalAlertsSchema = z.object({ enabled: z.boolean() });
export type OperationalAlerts = z.infer<typeof operationalAlertsSchema>;
