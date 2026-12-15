import type { AdminRole } from '@bora-marca/contracts';

/**
 * Usuários sintéticos de desenvolvimento (DATABASE_SCHEMA §10.2). Domínio `.test` é reservado e não entrega
 * e-mail. Negócios, cidades e catálogo entram com a TASK-005.
 */
export const SEED_USERS: readonly {
  email: string;
  name: string;
  adminRoles: readonly AdminRole[];
}[] = [
  { email: 'cliente@bora-marca.test', name: 'Cliente Exemplo', adminRoles: [] },
  { email: 'suporte@bora-marca.test', name: 'Suporte Exemplo', adminRoles: ['support_agent'] },
  { email: 'moderacao@bora-marca.test', name: 'Moderação Exemplo', adminRoles: ['moderator'] },
  { email: 'admin@bora-marca.test', name: 'Admin Exemplo', adminRoles: ['admin'] },
];
