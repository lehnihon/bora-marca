import { z } from 'zod';

import { TRACKING_CONSENT_VERSION } from './tracking.js';

import { slugSchema } from './location.js';
import { directPaymentMethodSchema } from './booking.js';
import { instantSchema, uuidSchema } from './primitives.js';

/** Pedido sob demanda, direto ou aberto por categoria (PRD §9.4, DATABASE_SCHEMA §4.6). */
export const serviceRequestStatusSchema = z.enum([
  'submitted',
  'viewed',
  'quoted',
  'accepted',
  'in_progress',
  'completed',
  'declined',
  'cancelled',
  'expired',
]);
export type ServiceRequestStatus = z.infer<typeof serviceRequestStatusSchema>;

export const requestUrgencySchema = z.enum(['flexible', 'standard', 'urgent']);
export type RequestUrgency = z.infer<typeof requestUrgencySchema>;

/** `ride_like` é um deslocamento entre dois endereços; não cria um sistema de transporte. */
export const requestContextSchema = z.enum(['general', 'home_service', 'ride_like']);
export type RequestContext = z.infer<typeof requestContextSchema>;

export const quoteStatusSchema = z.enum([
  'sent',
  'accepted',
  'rejected',
  'withdrawn',
  'expired',
  'superseded',
]);
export type QuoteStatus = z.infer<typeof quoteStatusSchema>;

export const requestAddressSchema = z.strictObject({
  line: z.string().trim().min(5).max(160),
  district: z.string().trim().min(2).max(80),
});
export type RequestAddress = z.infer<typeof requestAddressSchema>;

export const createServiceRequestSchema = z
  .strictObject({
    businessSlug: slugSchema,
    categorySlug: slugSchema,
    itemId: uuidSchema.nullable(),
    description: z.string().trim().min(10).max(1000),
    urgency: requestUrgencySchema,
    context: requestContextSchema,
    /** Atendimento no endereço do cliente, ou origem do deslocamento. */
    address: requestAddressSchema.nullable(),
    destination: requestAddressSchema.nullable(),
    preferredDate: z.iso.date().nullable(),
  })
  .superRefine((value, ctx) => {
    const need = (path: 'address' | 'destination') => {
      if (!value[path])
        ctx.addIssue({ code: 'custom', path: [path], message: 'Informe o endereço' });
    };
    if (value.context !== 'general') need('address');
    if (value.context === 'ride_like') need('destination');
  });
export type CreateServiceRequest = z.infer<typeof createServiceRequestSchema>;

/** Telefone ou e-mail no texto entregaria o contato antes do aceite (FR-REQUEST-001). */
const hasContact = (text: string) =>
  /\d{8,}/.test(text.replace(/[\s().-]/g, '')) || /\S+@\S+\.\S+/.test(text);

export const createOpenRequestSchema = z
  .strictObject({
    citySlug: slugSchema,
    categorySlug: slugSchema,
    neighborhoodSlug: slugSchema,
    description: z
      .string()
      .trim()
      .min(10)
      .max(1000)
      .refine((text) => !hasContact(text), 'Não inclua telefone nem e-mail.'),
    urgency: requestUrgencySchema,
    context: z.enum(['general', 'home_service']),
    /** Rua e número: só o profissional escolhido recebe, depois do aceite. */
    addressLine: z.string().trim().min(5).max(160).nullable(),
    preferredDate: z.iso.date().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.context === 'home_service' && !value.addressLine) {
      ctx.addIssue({ code: 'custom', path: ['addressLine'], message: 'Informe o endereço' });
    }
  });
export type CreateOpenRequest = z.infer<typeof createOpenRequestSchema>;

export const leadPreferenceSchema = z.strictObject({
  categorySlug: slugSchema,
  enabled: z.boolean(),
});
export type LeadPreference = z.infer<typeof leadPreferenceSchema>;

/** Categoria que o negócio orça e se os pedidos abertos dela chegam a ele. */
export const leadPreferenceOptionSchema = leadPreferenceSchema.extend({
  categoryName: z.string(),
});
export type LeadPreferenceOption = z.infer<typeof leadPreferenceOptionSchema>;

export const createQuoteSchema = z.strictObject({
  amountMinor: z.int().min(0).max(100_000_000),
  description: z.string().trim().min(10).max(1000),
  conditions: z.string().trim().min(1).max(600).nullable(),
  travelTerms: z.string().trim().min(1).max(300).nullable(),
  durationMinutes: z.int().min(1).max(43_200).nullable(),
  /** Horário local do negócio, `AAAA-MM-DDTHH:MM`. */
  proposedStartsAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    .nullable(),
  /** Último dia em que a proposta vale, no fuso do negócio. */
  validUntil: z.iso.date(),
});
export type CreateQuote = z.infer<typeof createQuoteSchema>;

export const acceptQuoteSchema = z.strictObject({ paymentMethod: directPaymentMethodSchema });
export type AcceptQuote = z.infer<typeof acceptQuoteSchema>;

export const requestActionSchema = z.enum([
  'quote',
  'decline',
  'accept',
  'withdraw',
  'on_the_way',
  'arrive',
  'start',
  'complete',
  'cancel',
  'report_paid',
  'dispute',
]);
export type RequestAction = z.infer<typeof requestActionSchema>;

export const requestTransitionSchema = z.strictObject({
  action: z.enum(['decline', 'on_the_way', 'arrive', 'start', 'complete', 'cancel']),
  reason: z.string().trim().min(3).max(300).nullable(),
  /** Só com `on_the_way`: consentimento para compartilhar a posição neste deslocamento. */
  trackingConsentVersion: z.literal(TRACKING_CONSENT_VERSION).optional(),
});
export type RequestTransition = z.infer<typeof requestTransitionSchema>;

export const requestDisputeSchema = z.strictObject({ reason: z.string().trim().min(10).max(500) });

export const quoteSchema = z.object({
  id: uuidSchema,
  version: z.int().positive(),
  status: quoteStatusSchema,
  amountMinor: z.int().min(0),
  currency: z.string(),
  description: z.string(),
  conditions: z.string().nullable(),
  travelTerms: z.string().nullable(),
  durationMinutes: z.int().nullable(),
  proposedStartsAt: instantSchema.nullable(),
  validUntil: instantSchema,
  createdAt: instantSchema,
  businessName: z.string(),
});
export type Quote = z.infer<typeof quoteSchema>;

export const serviceRequestSchema = z.object({
  id: uuidSchema,
  role: z.enum(['customer', 'provider']),
  status: serviceRequestStatusSchema,
  mode: z.enum(['direct', 'open_category']),
  /** Nulos no pedido aberto até o cliente aceitar uma proposta. */
  businessName: z.string().nullable(),
  businessSlug: slugSchema.nullable(),
  categorySlug: slugSchema,
  categoryName: z.string(),
  itemName: z.string().nullable(),
  customerName: z.string(),
  /** Só depois do aceite, para quem vai atender. */
  customerPhone: z.string().nullable(),
  /** Só para o negócio escolhido, depois do aceite (ADR 0023). */
  customerPhotoUrl: z.url().nullable(),
  description: z.string(),
  urgency: requestUrgencySchema,
  context: requestContextSchema,
  district: z.string().nullable(),
  /** Rua e número: o negócio só recebe depois do aceite. */
  address: z.string().nullable(),
  destination: z.string().nullable(),
  preferredDate: z.string().nullable(),
  timezone: z.string(),
  quotes: z.array(quoteSchema),
  acceptedQuoteId: uuidSchema.nullable(),
  paymentMethod: directPaymentMethodSchema.nullable(),
  paymentStatus: z.enum(['pending', 'reported_paid', 'reported_refunded']),
  onTheWayAt: instantSchema.nullable(),
  arrivedAt: instantSchema.nullable(),
  statusReason: z.string().nullable(),
  disputed: z.boolean(),
  /**
   * Só ao cliente, no pedido aberto: se algum convite ainda espera a liberação para quem não tem plano prioritário
   * (6 horas, TASK-018). Não identifica nem conta negócios, e a prioridade não muda a ordem das propostas.
   */
  inviteWave: z
    .object({
      state: z.enum(['priority_first', 'all_invited']),
      standardReleaseAt: instantSchema.nullable(),
    })
    .nullable(),
  actions: z.array(requestActionSchema),
  createdAt: instantSchema,
});
export type ServiceRequest = z.infer<typeof serviceRequestSchema>;

/** O que o cliente pode pedir a um negócio. */
export const requestOptionsSchema = z.object({
  businessName: z.string(),
  businessSlug: slugSchema,
  categories: z.array(z.object({ slug: slugSchema, name: z.string() })),
  items: z.array(z.object({ id: uuidSchema, name: z.string(), categorySlug: slugSchema })),
});
export type RequestOptions = z.infer<typeof requestOptionsSchema>;
