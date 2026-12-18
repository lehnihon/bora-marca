import { z } from 'zod';

import { instantSchema } from './primitives.js';

export const adminRoleSchema = z.enum(['support_agent', 'moderator', 'admin']);

export const grantAdminRoleRequestSchema = z
  .object({
    userId: z.string().min(1).max(64),
    role: adminRoleSchema,
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export const revokeAdminRoleRequestSchema = z
  .object({
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export const adminRoleAssignmentSchema = z.object({
  id: z.uuid(),
  userId: z.string(),
  role: adminRoleSchema,
  grantedByUserId: z.string().nullable(),
  grantedAt: instantSchema,
  revokedAt: instantSchema.nullable(),
});

export type AdminRole = z.infer<typeof adminRoleSchema>;
export type GrantAdminRoleRequest = z.infer<typeof grantAdminRoleRequestSchema>;
export type RevokeAdminRoleRequest = z.infer<typeof revokeAdminRoleRequestSchema>;
export type AdminRoleAssignment = z.infer<typeof adminRoleAssignmentSchema>;

/** Filas que o backoffice acompanha; cada uma aparece só para quem tem papel nela. */
export const adminAlertModuleSchema = z.enum([
  'claims',
  'profile_requests',
  'review_reports',
  'promotion_reports',
  'disputes',
  'failed_deliveries',
]);
export type AdminAlertModule = z.infer<typeof adminAlertModuleSchema>;

/** Pendências da fila, só contagem: o conteúdo continua na tela de cada módulo, com auditoria. */
export const adminAlertsSchema = z.object({
  items: z.array(z.object({ module: adminAlertModuleSchema, pending: z.number().int().min(0) })),
});
export type AdminAlerts = z.infer<typeof adminAlertsSchema>;
