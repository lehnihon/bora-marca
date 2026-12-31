'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Form, TextField } from '../../components/form';
import { GoogleSignIn } from '../../components/GoogleSignIn';
import { Notice } from '../../components/Notice';
import { authClient } from '../../lib/auth/client';
import { mapAuthError } from '../../lib/auth/errors';
import { routes } from '../../lib/navigation';
import { AuthLayout } from './AuthLayout';
import { signInFormSchema, type SignInFormValues } from './schemas';
import { DetailCard } from '../../components/Detail';

export type SignInNotice = 'verified' | 'signed_out' | 'google_error';

export function SignInScreen({
  nextPath,
  notice,
  google = false,
}: {
  readonly nextPath: string;
  readonly notice?: SignInNotice | undefined;
  /** O servidor tem as credenciais do Google. */
  readonly google?: boolean;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<SignInFormValues>({
      initialValues: { email: '', password: '' },
      validation: { resolver: zodResolver(signInFormSchema) },
    }),
  );

  async function submit(values: SignInFormValues) {
    const { error } = await authClient.signIn.email({
      email: values.email.trim(),
      password: values.password,
    });
    if (error) return mapAuthError(error);
    router.replace(nextPath);
    router.refresh();
    return undefined;
  }

  return (
    <AuthLayout title="Entrar" lead="Use o e-mail e a senha da sua conta Bora Marca.">
      {notice === 'google_error' ? (
        <Notice tone="warning" role="status" title="Não foi possível entrar com o Google">
          Se ainda não tem conta, use Criar conta.
        </Notice>
      ) : null}
      {notice === 'verified' ? (
        <Notice tone="success" role="status" title="E-mail confirmado">
          Agora é só entrar com sua senha.
        </Notice>
      ) : null}
      {notice === 'signed_out' ? (
        <Notice tone="info" role="status" title="Você saiu da sua conta" />
      ) : null}
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="auth-title"
        submitLabel="Entrar"
        pendingLabel="Entrando…"
      >
        <DetailCard>
          <TextField
            name="email"
            label="E-mail"
            type="email"
            autoComplete="email"
            inputMode="email"
          />
          <TextField
            name="password"
            label="Senha"
            type="password"
            autoComplete="current-password"
          />
        </DetailCard>
      </Form>
      {google ? <GoogleSignIn nextPath={nextPath} /> : null}
      <p className="text-ink-secondary">
        Ainda não tem conta?{' '}
        <Link href={routes.signUp} className="font-semibold text-brand-primary underline-offset-2">
          Criar conta
        </Link>
      </p>
    </AuthLayout>
  );
}
