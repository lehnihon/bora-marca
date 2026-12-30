import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { getSession } from '../../lib/api/server';
import { routes } from '../../lib/navigation';

/** Área de quem atende: a conta de cliente não tem o que fazer aqui. */
export default async function BusinessLayout({ children }: { readonly children: ReactNode }) {
  const session = await getSession();
  if (session.status === 'authenticated' && session.me.accountType === 'customer') {
    redirect(routes.home);
  }
  return children;
}
