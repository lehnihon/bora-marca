import type { AdminRole } from '@bora-marca/contracts';

/**
 * Quem está agindo, derivado da sessão Better Auth no servidor. O tipo da conta (cliente ou profissional, ADR 0026) fica no perfil: quem é cliente é
 * `customer` dos próprios recursos; `provider`/`business_staff` vêm de memberships por negócio (TASK-005) e
 * `admin`/`moderator`/`support_agent` só de `admin_role_assignments` ativos.
 */
export interface Actor {
  readonly userId: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly name: string;
  readonly sessionId: string;
  readonly sessionCreatedAt: Date;
  readonly adminRoles: readonly AdminRole[];
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Definido pelo SessionGuard em rotas autenticadas. */
      actor?: Actor;
    }
  }
}
