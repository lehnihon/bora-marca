import type { Metadata } from 'next';

import { safeNextPath } from '../../lib/navigation';
import { SignInScreen } from '../../screens/auth/SignInScreen';

export const metadata: Metadata = { title: 'Entrar' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SignInPage({
  searchParams,
}: {
  readonly searchParams: SearchParams;
}) {
  const params = await searchParams;
  return (
    <SignInScreen
      nextPath={safeNextPath(params['next'])}
      signedOut={params['signed_out'] === '1'}
    />
  );
}
