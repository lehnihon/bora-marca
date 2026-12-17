import { z } from 'zod';

const days = z.number().int().min(1).max(365);
const count = z.number().int().min(1).max(50);

/** Regra de pausa de novas reservas por cancelamentos e ausências do cliente; editável pelo admin. */
export const bookingRestrictionRulesSchema = z.strictObject({
  enabled: z.boolean(),
  cancellationThreshold: count,
  cancellationWindowDays: days,
  noShowThreshold: count,
  noShowWindowDays: days,
  pauseDays: z.number().int().min(1).max(90),
});
export type BookingRestrictionRules = z.infer<typeof bookingRestrictionRulesSchema>;

/** Valores iniciais: o PRD não fixa os números (decisão de 2026-12-17). */
export const DEFAULT_BOOKING_RESTRICTION_RULES: BookingRestrictionRules = {
  enabled: true,
  cancellationThreshold: 3,
  cancellationWindowDays: 7,
  noShowThreshold: 2,
  noShowWindowDays: 30,
  pauseDays: 7,
};
