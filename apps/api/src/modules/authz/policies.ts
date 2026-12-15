import type { AdminRole } from '@bora-marca/contracts';

import type { Actor } from './actor.js';

export const hasAnyAdminRole = (actor: Actor, roles: readonly AdminRole[]) =>
  actor.adminRoles.some((role) => roles.includes(role));

/**
 * Perfil de outro usuário: só o próprio titular, ou suporte/admin (com auditoria na rota). Um `customer` nunca
 * lê o perfil de outro `customer`, mesmo trocando o identificador na URL (AC-MVP-016).
 */
export function canViewUserProfile(actor: Actor, targetUserId: string): boolean {
  return actor.userId === targetUserId || hasAnyAdminRole(actor, ['support_agent', 'admin']);
}

/** Só `admin` concede/revoga papéis administrativos; suporte e moderação não escalam privilégios. */
export const canManageAdminRoles = (actor: Actor) => hasAnyAdminRole(actor, ['admin']);
