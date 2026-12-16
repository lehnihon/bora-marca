import 'server-only';

import type { AdminRole, MeResponse } from '@bora-marca/contracts';
import { redirect } from 'next/navigation';

import { getSession } from '../api/server';
import { hasAnyRole, routes } from '../navigation';

export type StaffAccess =
  | { readonly status: 'granted'; readonly me: MeResponse }
  | { readonly status: 'denied'; readonly me: MeResponse }
  | { readonly status: 'unavailable' };

/**
 * Guard server-side do backoffice. Conveniência de UX: quem decide de fato é a API, que
 * revalida papel e escopo em toda rota `/admin` (ARCHITECTURE §4.4). Anônimo vai ao login.
 */
export async function requireStaff(
  nextPath: string,
  required: readonly AdminRole[] = ['support_agent', 'moderator', 'admin'],
): Promise<StaffAccess> {
  const session = await getSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(nextPath)}`);
  }
  if (session.status === 'unavailable') return { status: 'unavailable' };
  return hasAnyRole(session.me.capabilities.adminRoles, required)
    ? { status: 'granted', me: session.me }
    : { status: 'denied', me: session.me };
}
