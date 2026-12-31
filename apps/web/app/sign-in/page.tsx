import type { Metadata } from 'next';

import { hasGoogleSignIn } from '../../lib/api/auth-options';
import { safeNextPath } from '../../lib/navigation';
import { SignInScreen, type SignInNotice } from '../../screens/auth/SignInScreen';

export const metadata: Metadata = { title: 'Entrar' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SignInPage({
  searchParams,
}: {
  readonly searchParams: SearchParams;
}) {
  const params = await searchParams;
  const notice: SignInNotice | undefined =
    params['verified'] === '1'
      ? 'verified'
      : params['signed_out'] === '1'
        ? 'signed_out'
        : undefined;
  return (
    <SignInScreen
      nextPath={safeNextPath(params['next'])}
      notice={params['google'] === 'error' ? 'google_error' : notice}
      google={await hasGoogleSignIn()}
    />
  );
}
