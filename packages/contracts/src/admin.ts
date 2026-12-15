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
