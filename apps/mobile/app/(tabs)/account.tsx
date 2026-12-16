import { Redirect } from 'expo-router';

import { authClient } from '../../lib/auth/client';
import { routes } from '../../lib/navigation';
import { AccountScreen } from '../../screens/account/AccountScreen';
import { LoadingScreen } from '../../screens/LoadingScreen';

/** Guard da conta: sem sessão local vai ao login; com sessão, a API revalida em `/me`. */
export default function AccountRoute() {
  const session = authClient.useSession();
  if (session.isPending) return <LoadingScreen label="Verificando sua sessão…" />;
  if (!session.data)
    return <Redirect href={{ pathname: routes.signIn, params: { next: routes.account } }} />;
  return <AccountScreen />;
}
