import 'server-only';

import { redirect } from 'next/navigation';

import { routes } from '../navigation';
import { getSession, type SessionState } from './server';

/** As telas de cliente não existem para a conta de profissional (ADR 0026). */
export async function getCustomerSession(): Promise<SessionState> {
  const session = await getSession();
  if (session.status === 'authenticated' && session.me.accountType === 'professional') {
    redirect(routes.business);
  }
  return session;
}
