import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { authClient } from '../lib/auth/client';
import { routes } from '../lib/navigation';
import { LoadingScreen } from '../screens/LoadingScreen';

/** Guard das telas com conta: sem sessão local vai ao login e volta para o destino depois. */
export function RequireSession({
  next,
  children,
}: {
  readonly next: string;
  readonly children: ReactNode;
}) {
  const session = authClient.useSession();
  if (session.isPending) return <LoadingScreen label="Verificando sua sessão…" />;
  if (!session.data) return <Redirect href={{ pathname: routes.signIn, params: { next } }} />;
  return <>{children}</>;
}
