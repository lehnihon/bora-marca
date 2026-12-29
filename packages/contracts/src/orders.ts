import { z } from 'zod';

import { directPaymentMethodSchema } from './booking.js';
import { cartSchema } from './cart.js';
import { uuidSchema } from './primitives.js';

export const orderStatusSchema = z.enum([
  'pending_provider',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'ready_for_delivery',
  'out_for_delivery',
  'completed',
  'rejected',
  'cancelled',
  'expired',
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

/** Pedido interno: como o cliente recebe é combinado direto, pelo WhatsApp. */
export const createOrderSchema = z.object({
  businessSlug: z.string().min(1).max(140),
  items: cartSchema,
  requestedAt: localDateTime,
  paymentMethod: directPaymentMethodSchema,
  notes: z.string().trim().max(300).nullable(),
  /** Total que o cliente viu; preço que mudou no meio do caminho vira conflito. */
  expectedTotalMinor: z.number().int().min(0),
});
export type CreateOrder = z.infer<typeof createOrderSchema>;

export const orderActionSchema = z.enum([
  'confirm',
  'reject',
  'prepare',
  'ready',
  'complete',
  'cancel',
  'report_paid',
  'dispute',
]);
export type OrderAction = z.infer<typeof orderActionSchema>;

export const orderTransitionSchema = z.object({
  action: orderActionSchema.exclude(['report_paid', 'dispute']),
  reason: z.string().trim().min(3).max(300).nullable(),
});
export type OrderTransition = z.infer<typeof orderTransitionSchema>;

export const orderDisputeSchema = z.object({ reason: z.string().trim().min(10).max(500) });

export const orderSchema = z.object({
  id: uuidSchema,
  number: z.string(),
  role: z.enum(['customer', 'provider']),
  status: orderStatusSchema,
  businessName: z.string(),
  businessSlug: z.string(),
  businessImageUrl: z.url().nullable(),
  customerName: z.string(),
  customerPhone: z.string().nullable(),
  /** Conversa com o outro lado sobre este pedido; nulo sem telefone visível. */
  whatsappUrl: z.url().nullable(),
  items: z.array(
    z.object({
      name: z.string(),
      quantity: z.number().int(),
      lineTotalMinor: z.number().int(),
    }),
  ),
  totalMinor: z.number().int(),
  currency: z.string(),
  notes: z.string().nullable(),
  requestedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  timezone: z.string(),
  paymentMethod: directPaymentMethodSchema,
  paymentStatus: z.enum(['pending', 'reported_paid', 'reported_refunded']),
  statusReason: z.string().nullable(),
  disputed: z.boolean(),
  actions: z.array(orderActionSchema),
  createdAt: z.iso.datetime(),
});
export type Order = z.infer<typeof orderSchema>;
