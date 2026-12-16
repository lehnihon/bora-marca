import { adminRoleSchema, type AdminRoleAssignment } from '@bora-marca/contracts';
import { z } from 'zod';

import type { FieldOption } from '../../components/form';
import { roleLabels } from '../../lib/navigation';

const reason = z
  .string()
  .trim()
  .min(5, 'Descreva o motivo com pelo menos 5 caracteres.')
  .max(500, 'Use no máximo 500 caracteres.');

/** Schemas visuais; a API revalida com `grantAdminRoleRequestSchema`/`revoke…`. */
export const grantFormSchema = z.object({
  userId: z.string().trim().min(1, 'Informe o ID do usuário.').max(64, 'ID longo demais.'),
  role: z.union([adminRoleSchema, z.literal('')]).refine((value): boolean => value !== '', {
    error: 'Escolha o papel.',
  }),
  reason,
});
export const revokeFormSchema = z.object({ reason });

/** `role` começa vazio até a escolha (o `: boolean` evita o estreitamento pelo predicado). */
export type GrantFormValues = z.infer<typeof grantFormSchema>;
export type RevokeFormValues = z.infer<typeof revokeFormSchema>;

export const roleOptions: readonly FieldOption[] = adminRoleSchema.options.map((role) => ({
  value: role,
  label: roleLabels[role],
}));

/** Substitui a linha pelo id ou a coloca no topo (concessão nova/reativada). */
export function upsertAssignment(
  rows: readonly AdminRoleAssignment[],
  next: AdminRoleAssignment,
): AdminRoleAssignment[] {
  return rows.some((row) => row.id === next.id)
    ? rows.map((row) => (row.id === next.id ? next : row))
    : [next, ...rows];
}

export function formatInstant(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso));
}
