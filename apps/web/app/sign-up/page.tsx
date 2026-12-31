import type { Metadata } from 'next';

import { hasGoogleSignIn } from '../../lib/api/auth-options';
import { SignUpScreen } from '../../screens/auth/SignUpScreen';

export const metadata: Metadata = { title: 'Criar conta' };

export default async function SignUpPage({ searchParams }: PageProps<'/sign-up'>) {
  const { type } = await searchParams;
  return (
    <SignUpScreen
      initialType={type === 'professional' ? 'professional' : undefined}
      google={await hasGoogleSignIn()}
    />
  );
}
