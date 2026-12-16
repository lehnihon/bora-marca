import { z } from 'zod';

import { localTimeSchema, uuidSchema } from './primitives.js';

export const staffInputSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  bio: z.string().trim().min(1).max(300).nullable(),
  isActive: z.boolean(),
  /** Liga o profissional à conta de quem está cadastrando (agenda própria). */
  isSelf: z.boolean(),
  serviceIds: z.array(uuidSchema).max(100),
});
export type StaffInput = z.infer<typeof staffInputSchema>;

export const managedStaffSchema = z.object({
  id: uuidSchema,
  displayName: z.string(),
  bio: z.string().nullable(),
  isActive: z.boolean(),
  isSelf: z.boolean(),
  serviceIds: z.array(uuidSchema),
});
export type ManagedStaff = z.infer<typeof managedStaffSchema>;

/** Horário civil no fuso do negócio; o servidor converte para UTC. */
export const localDateTimeSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, 'Data e hora inválidas.');

export const weeklyIntervalSchema = z.object({
  /** 0 = domingo. */
  weekday: z.number().int().min(0).max(6),
  start: localTimeSchema,
  end: localTimeSchema,
});
export type WeeklyInterval = z.infer<typeof weeklyIntervalSchema>;

export const weeklyHoursInputSchema = z
  .object({
    /** `null`: horário padrão do negócio. */
    staffId: uuidSchema.nullable(),
    intervals: z.array(weeklyIntervalSchema).max(28),
  })
  .superRefine(({ intervals }, ctx) => {
    intervals.forEach((item, index) => {
      const issue = (message: string) => {
        ctx.addIssue({ code: 'custom', path: ['intervals', index], message });
      };
      if (item.start >= item.end) issue('O fim precisa ser depois do início.');
      const overlaps = intervals.some(
        (other, at) =>
          at < index &&
          other.weekday === item.weekday &&
          other.start < item.end &&
          item.start < other.end,
      );
      if (overlaps) issue('Os intervalos do mesmo dia não podem se sobrepor.');
    });
  });
export type WeeklyHoursInput = z.infer<typeof weeklyHoursInputSchema>;

export const weeklyHoursSchema = z.object({
  staffId: uuidSchema.nullable(),
  timezone: z.string(),
  intervals: z.array(weeklyIntervalSchema),
});
export type WeeklyHours = z.infer<typeof weeklyHoursSchema>;

export const availabilityExceptionKindSchema = z.enum(['closed', 'custom_open']);
export type AvailabilityExceptionKind = z.infer<typeof availabilityExceptionKindSchema>;

export const availabilityExceptionInputSchema = z
  .object({
    staffId: uuidSchema.nullable(),
    kind: availabilityExceptionKindSchema,
    startsAt: localDateTimeSchema,
    endsAt: localDateTimeSchema,
    reason: z.string().trim().min(1).max(200).nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.endsAt <= value.startsAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['endsAt'],
        message: 'O fim precisa ser depois do início.',
      });
    }
  });
export type AvailabilityExceptionInput = z.infer<typeof availabilityExceptionInputSchema>;

export const availabilityExceptionSchema = z.object({
  id: uuidSchema,
  staffId: uuidSchema.nullable(),
  kind: availabilityExceptionKindSchema,
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  timezone: z.string(),
  reason: z.string().nullable(),
});
export type AvailabilityException = z.infer<typeof availabilityExceptionSchema>;
