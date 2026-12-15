import type { Metadata } from 'next';

import { SignUpScreen } from '../../screens/auth/SignUpScreen';

export const metadata: Metadata = { title: 'Criar conta' };

export default function SignUpPage() {
  return <SignUpScreen />;
}
